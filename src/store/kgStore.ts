import { useEffect } from 'react';
import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import {
  applyEdgeChanges,
  applyNodeChanges,
  type Connection,
  type Edge,
  type EdgeChange,
  MarkerType,
  type Node,
  type NodeChange,
  type Viewport as RFViewport,
} from 'reactflow';
import type { Article, Folder, GraphEdgeData, GraphMeta, GraphNodeData, Port, Viewport, WorkspaceV2 } from '../types';

interface KGStore {
  folders: Folder[];
  graphs: GraphMeta[];
  currentFolderId: string | null;
  currentGraphId: string | null;

  nodes: Node<GraphNodeData>[];
  edges: Edge<GraphEdgeData>[];
  viewport: Viewport;

  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  isPanelOpen: boolean;
  editingArticle: Article | null;
  leftPanelCollapsed: boolean;
  focusNodeRequestId: string | null;

  loadWorkspace: () => void;
  saveWorkspace: () => void;
  exportWorkspace: () => string;
  importWorkspace: (jsonString: string) => void;

  createFolder: (name: string, parentId: string | null) => string;
  renameFolder: (id: string, name: string) => void;
  deleteFolder: (id: string) => boolean;
  selectFolder: (id: string | null) => void;

  createGraph: (folderId: string, name: string) => string;
  renameGraph: (id: string, name: string) => void;
  deleteGraph: (id: string) => void;
  selectGraph: (id: string) => void;

  addNode: (x: number, y: number) => void;
  updateNodeData: (id: string, updates: Partial<GraphNodeData>) => void;
  deleteNode: (id: string) => void;
  applyNodeChanges: (changes: NodeChange[]) => void;

  addEdgeFromConnection: (conn: Connection) => void;
  updateEdgeData: (id: string, updates: Partial<GraphEdgeData>) => void;
  deleteEdge: (id: string) => void;
  applyEdgeChanges: (changes: EdgeChange[]) => void;
  reconnectEdge: (oldEdgeId: string, newConnection: Connection) => void;

  setSelectedNode: (id: string | null) => void;
  setSelectedEdge: (id: string | null) => void;
  setIsPanelOpen: (open: boolean) => void;
  setEditingArticle: (article: Article | null) => void;
  setLeftPanelCollapsed: (collapsed: boolean) => void;

  addArticle: (nodeId: string, article: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>) => void;
  updateArticle: (nodeId: string, articleId: string, updates: Partial<Article>) => void;
  deleteArticle: (nodeId: string, articleId: string) => void;

  setViewport: (viewport: RFViewport) => void;
  requestFocusNode: (nodeId: string) => void;
  clearFocusRequest: () => void;
}

const STORAGE_KEY_V2 = 'knowledge-graph-workspace-v2';
const STORAGE_KEY_V1 = 'knowledge-graph-data';

type LegacyGraph = {
  id: string;
  name: string;
  description?: string;
  nodes: Array<{
    id: string;
    title: string;
    x: number;
    y: number;
    width: number;
    height: number;
    backgroundColor: string;
    borderColor: string;
    articles: Article[];
    createdAt: string;
    updatedAt: string;
  }>;
  connections: Array<{
    id: string;
    sourceId: string;
    targetId: string;
    color: string;
    lineType: 'bezier' | 'straight';
    arrow: boolean;
    bidirectional: boolean;
  }>;
  viewport: Viewport;
  createdAt: string;
  updatedAt: string;
};

const nowIso = () => new Date().toISOString();

const createDefaultPorts = (): Port[] => [
  { id: 'in-top', name: '上', direction: 'in' },
  { id: 'in-left', name: '左', direction: 'in' },
  { id: 'out-bottom', name: '下', direction: 'out' },
  { id: 'out-right', name: '右', direction: 'out' },
];

const withEdgePresentation = (edge: Edge<GraphEdgeData>): Edge<GraphEdgeData> => {
  const color = edge.data?.color ?? '#B8B8B8';
  const thickness = edge.data?.thickness ?? 2;
  const arrow = edge.data?.arrow ?? true;
  const label = edge.data?.name?.trim() ? edge.data.name.trim() : '';
  return {
    ...edge,
    label,
    style: {
      ...(edge.style || {}),
      stroke: color,
      strokeWidth: thickness,
    },
    markerEnd: arrow
      ? {
          type: MarkerType.ArrowClosed,
          color,
        }
      : undefined,
    labelStyle: label
      ? {
          fill: '#111827',
          fontSize: 12,
        }
      : undefined,
  };
};

const createEmptyWorkspace = (): WorkspaceV2 => {
  const folderId = uuidv4();
  const graphId = uuidv4();
  const t = nowIso();
  return {
    version: 2,
    folders: [
      {
        id: folderId,
        name: '默认文件夹',
        parentId: null,
        order: 0,
        createdAt: t,
        updatedAt: t,
      },
    ],
    graphs: [
      {
        id: graphId,
        folderId,
        name: '默认图谱',
        createdAt: t,
        updatedAt: t,
      },
    ],
    currentFolderId: folderId,
    currentGraphId: graphId,
    graphStates: {
      [graphId]: {
        nodes: [],
        edges: [],
        viewport: { x: 0, y: 0, zoom: 1 },
        updatedAt: t,
      },
    },
  };
};

const migrateFromV1 = (legacy: LegacyGraph): WorkspaceV2 => {
  const ws = createEmptyWorkspace();
  const graphId = ws.currentGraphId!;
  const t = nowIso();
  ws.graphs = ws.graphs.map((g) => (g.id === graphId ? { ...g, name: legacy.name || '默认图谱', updatedAt: t } : g));

  const nodes: Node<GraphNodeData>[] = legacy.nodes.map((n) => ({
    id: n.id,
    type: 'floatingNode',
    position: { x: n.x, y: n.y },
    data: {
      title: n.title,
      width: n.width,
      height: n.height,
      backgroundColor: n.backgroundColor,
      borderColor: n.borderColor,
      articles: n.articles || [],
      ports: createDefaultPorts(),
      createdAt: n.createdAt || t,
      updatedAt: n.updatedAt || t,
    },
  }));

  const edges: Edge<GraphEdgeData>[] = legacy.connections.map((c) =>
    withEdgePresentation({
      id: c.id,
      source: c.sourceId,
      target: c.targetId,
      sourceHandle: 'out-bottom',
      targetHandle: 'in-top',
      type: c.lineType === 'straight' ? 'straight' : 'default',
      data: {
        name: '',
        type: '关联',
        weight: undefined,
        color: c.color || '#B8B8B8',
        thickness: 2,
        arrow: c.arrow ?? true,
        bidirectional: c.bidirectional ?? false,
        createdAt: t,
        updatedAt: t,
      },
    })
  );

  ws.graphStates[graphId] = {
    nodes,
    edges,
    viewport: legacy.viewport || { x: 0, y: 0, zoom: 1 },
    updatedAt: t,
  };
  return ws;
};

const safeParseWorkspaceV2 = (raw: string): WorkspaceV2 | null => {
  try {
    const data = JSON.parse(raw) as WorkspaceV2;
    if (data && data.version === 2 && Array.isArray(data.folders) && Array.isArray(data.graphs) && data.graphStates) {
      return data;
    }
    return null;
  } catch {
    return null;
  }
};

const safeParseLegacy = (raw: string): LegacyGraph | null => {
  try {
    const data = JSON.parse(raw) as LegacyGraph;
    if (data && Array.isArray(data.nodes) && Array.isArray(data.connections) && data.viewport) return data;
    return null;
  } catch {
    return null;
  }
};

const getGraphState = (ws: WorkspaceV2, graphId: string) => {
  const t = nowIso();
  if (!ws.graphStates[graphId]) {
    ws.graphStates[graphId] = { nodes: [], edges: [], viewport: { x: 0, y: 0, zoom: 1 }, updatedAt: t };
  }
  return ws.graphStates[graphId];
};

export const useKGStore = create<KGStore>((set, get) => ({
  folders: [],
  graphs: [],
  currentFolderId: null,
  currentGraphId: null,

  nodes: [],
  edges: [],
  viewport: { x: 0, y: 0, zoom: 1 },

  selectedNodeId: null,
  selectedEdgeId: null,
  isPanelOpen: false,
  editingArticle: null,
  leftPanelCollapsed: false,
  focusNodeRequestId: null,

  loadWorkspace: () => {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
    const parsedV2 = rawV2 ? safeParseWorkspaceV2(rawV2) : null;
    if (parsedV2) {
      const graphId = parsedV2.currentGraphId || parsedV2.graphs[0]?.id || null;
      const folderId = parsedV2.currentFolderId || parsedV2.folders[0]?.id || null;
      const state = graphId ? getGraphState(parsedV2, graphId) : null;
      set({
        folders: parsedV2.folders,
        graphs: parsedV2.graphs,
        currentFolderId: folderId,
        currentGraphId: graphId,
        nodes: state?.nodes || [],
        edges: state?.edges || [],
        viewport: state?.viewport || { x: 0, y: 0, zoom: 1 },
      });
      return;
    }

    const rawV1 = localStorage.getItem(STORAGE_KEY_V1);
    const legacy = rawV1 ? safeParseLegacy(rawV1) : null;
    const ws = legacy ? migrateFromV1(legacy) : createEmptyWorkspace();
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(ws));
    const graphId = ws.currentGraphId!;
    const state = getGraphState(ws, graphId);
    set({
      folders: ws.folders,
      graphs: ws.graphs,
      currentFolderId: ws.currentFolderId,
      currentGraphId: ws.currentGraphId,
      nodes: state.nodes,
      edges: state.edges,
      viewport: state.viewport,
    });
  },

  saveWorkspace: () => {
    const {
      folders,
      graphs,
      currentFolderId,
      currentGraphId,
      nodes,
      edges,
      viewport,
    } = get();
    const raw = localStorage.getItem(STORAGE_KEY_V2);
    const base = raw ? safeParseWorkspaceV2(raw) : null;
    const ws = base || createEmptyWorkspace();
    ws.folders = folders;
    ws.graphs = graphs;
    ws.currentFolderId = currentFolderId;
    ws.currentGraphId = currentGraphId;
    if (currentGraphId) {
      ws.graphStates[currentGraphId] = {
        nodes,
        edges,
        viewport,
        updatedAt: nowIso(),
      };
    }
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(ws));
  },

  exportWorkspace: () => {
    get().saveWorkspace();
    const raw = localStorage.getItem(STORAGE_KEY_V2);
    const ws = raw ? safeParseWorkspaceV2(raw) : null;
    return JSON.stringify(ws || createEmptyWorkspace(), null, 2);
  },

  importWorkspace: (jsonString: string) => {
    const ws = safeParseWorkspaceV2(jsonString);
    if (!ws) throw new Error('Invalid workspace');
    localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(ws));
    const graphId = ws.currentGraphId || ws.graphs[0]?.id || null;
    const folderId = ws.currentFolderId || ws.folders[0]?.id || null;
    const state = graphId ? getGraphState(ws, graphId) : null;
    set({
      folders: ws.folders,
      graphs: ws.graphs,
      currentFolderId: folderId,
      currentGraphId: graphId,
      nodes: state?.nodes || [],
      edges: state?.edges || [],
      viewport: state?.viewport || { x: 0, y: 0, zoom: 1 },
      selectedNodeId: null,
      selectedEdgeId: null,
      isPanelOpen: false,
      editingArticle: null,
    });
  },

  createFolder: (name: string, parentId: string | null) => {
    const t = nowIso();
    const id = uuidv4();
    set((state) => {
      const siblings = state.folders.filter((f) => f.parentId === parentId);
      const order = siblings.length ? Math.max(...siblings.map((f) => f.order)) + 1 : 0;
      return {
        folders: [
          ...state.folders,
          {
            id,
            name: name.trim() || '新建文件夹',
            parentId,
            order,
            createdAt: t,
            updatedAt: t,
          },
        ],
      };
    });
    return id;
  },

  renameFolder: (id: string, name: string) => {
    const t = nowIso();
    set((state) => ({
      folders: state.folders.map((f) => (f.id === id ? { ...f, name: name.trim() || f.name, updatedAt: t } : f)),
    }));
  },

  deleteFolder: (id: string) => {
    const { folders, graphs, currentFolderId } = get();
    const hasChild = folders.some((f) => f.parentId === id);
    const hasGraphs = graphs.some((g) => g.folderId === id);
    if (hasChild || hasGraphs) return false;
    set((state) => ({
      folders: state.folders.filter((f) => f.id !== id),
      currentFolderId: state.currentFolderId === id ? null : state.currentFolderId,
      ...(currentFolderId === id ? { currentGraphId: null, nodes: [], edges: [] } : {}),
    }));
    return true;
  },

  selectFolder: (id: string | null) => {
    set({ currentFolderId: id });
  },

  createGraph: (folderId: string, name: string) => {
    const t = nowIso();
    const id = uuidv4();
    set((state) => ({
      graphs: [
        ...state.graphs,
        {
          id,
          folderId,
          name: name.trim() || '新建图谱',
          createdAt: t,
          updatedAt: t,
        },
      ],
      currentGraphId: id,
      currentFolderId: folderId,
      nodes: [],
      edges: [],
      viewport: { x: 0, y: 0, zoom: 1 },
      selectedNodeId: null,
      selectedEdgeId: null,
      isPanelOpen: false,
      editingArticle: null,
    }));
    get().saveWorkspace();
    return id;
  },

  renameGraph: (id: string, name: string) => {
    const t = nowIso();
    set((state) => ({
      graphs: state.graphs.map((g) => (g.id === id ? { ...g, name: name.trim() || g.name, updatedAt: t } : g)),
    }));
  },

  deleteGraph: (id: string) => {
    get().saveWorkspace();
    const raw = localStorage.getItem(STORAGE_KEY_V2);
    const ws = raw ? safeParseWorkspaceV2(raw) : null;
    if (ws) delete ws.graphStates[id];
    if (ws) localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(ws));

    set((state) => {
      const remaining = state.graphs.filter((g) => g.id !== id);
      const nextGraphId = state.currentGraphId === id ? remaining[0]?.id || null : state.currentGraphId;
      const nextFolderId =
        state.currentGraphId === id ? remaining[0]?.folderId || state.currentFolderId : state.currentFolderId;
      const nextState = ws && nextGraphId ? ws.graphStates[nextGraphId] : null;
      return {
        graphs: remaining,
        currentGraphId: nextGraphId,
        currentFolderId: nextFolderId,
        nodes: nextState?.nodes || (state.currentGraphId === id ? [] : state.nodes),
        edges: nextState?.edges || (state.currentGraphId === id ? [] : state.edges),
        viewport: nextState?.viewport || (state.currentGraphId === id ? { x: 0, y: 0, zoom: 1 } : state.viewport),
        selectedNodeId: null,
        selectedEdgeId: null,
        isPanelOpen: false,
        editingArticle: null,
      };
    });
  },

  selectGraph: (id: string) => {
    get().saveWorkspace();
    const raw = localStorage.getItem(STORAGE_KEY_V2);
    const ws = raw ? safeParseWorkspaceV2(raw) : null;
    const state = ws ? getGraphState(ws, id) : null;
    const folderId = get().graphs.find((g) => g.id === id)?.folderId || get().currentFolderId;
    set({
      currentGraphId: id,
      currentFolderId: folderId || null,
      nodes: state?.nodes || [],
      edges: state?.edges || [],
      viewport: state?.viewport || { x: 0, y: 0, zoom: 1 },
      selectedNodeId: null,
      selectedEdgeId: null,
      isPanelOpen: false,
      editingArticle: null,
    });
  },

  addNode: (x: number, y: number) => {
    const t = nowIso();
    const node: Node<GraphNodeData> = {
      id: uuidv4(),
      type: 'floatingNode',
      position: { x, y },
      data: {
        title: '新节点',
        width: 160,
        height: 80,
        backgroundColor: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderColor: '#764ba2',
        articles: [],
        ports: createDefaultPorts(),
        createdAt: t,
        updatedAt: t,
      },
    };
    set((state) => ({ nodes: [...state.nodes, node] }));
  },

  updateNodeData: (id: string, updates: Partial<GraphNodeData>) => {
    const t = nowIso();
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === id ? { ...n, data: { ...n.data, ...updates, updatedAt: t } } : n
      ),
    }));
  },

  deleteNode: (id: string) => {
    set((state) => ({
      nodes: state.nodes.filter((n) => n.id !== id),
      edges: state.edges.filter((e) => e.source !== id && e.target !== id),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
      isPanelOpen: state.selectedNodeId === id ? false : state.isPanelOpen,
    }));
  },

  applyNodeChanges: (changes: NodeChange[]) => {
    set((state) => ({ nodes: applyNodeChanges(changes, state.nodes) }));
  },

  addEdgeFromConnection: (conn: Connection) => {
    if (!conn.source || !conn.target) return;
    if (conn.source === conn.target) return;
    const t = nowIso();
    const edge: Edge<GraphEdgeData> = withEdgePresentation({
      id: uuidv4(),
      source: conn.source,
      target: conn.target,
      sourceHandle: conn.sourceHandle || 'out-bottom',
      targetHandle: conn.targetHandle || 'in-top',
      type: 'default',
      data: {
        name: '',
        type: '关联',
        weight: undefined,
        color: '#B8B8B8',
        thickness: 2,
        arrow: true,
        bidirectional: false,
        createdAt: t,
        updatedAt: t,
      },
    });
    set((state) => ({ edges: [...state.edges, edge] }));
  },

  updateEdgeData: (id: string, updates: Partial<GraphEdgeData>) => {
    const t = nowIso();
    set((state) => ({
      edges: state.edges.map((e) =>
        e.id === id
          ? withEdgePresentation({
              ...e,
              data: { ...e.data, ...updates, updatedAt: t },
            })
          : e
      ),
    }));
  },

  deleteEdge: (id: string) => {
    set((state) => ({
      edges: state.edges.filter((e) => e.id !== id),
      selectedEdgeId: state.selectedEdgeId === id ? null : state.selectedEdgeId,
    }));
  },

  applyEdgeChanges: (changes: EdgeChange[]) => {
    set((state) => ({ edges: applyEdgeChanges(changes, state.edges) as Edge<GraphEdgeData>[] }));
  },

  reconnectEdge: (oldEdgeId: string, newConnection: Connection) => {
    if (!newConnection.source || !newConnection.target) return;
    if (newConnection.source === newConnection.target) return;
    const t = nowIso();
    set((state) => ({
      edges: state.edges.map((e) => {
        if (e.id !== oldEdgeId) return e;
        return withEdgePresentation({
          ...e,
          source: newConnection.source!,
          target: newConnection.target!,
          sourceHandle: newConnection.sourceHandle || e.sourceHandle,
          targetHandle: newConnection.targetHandle || e.targetHandle,
          data: { ...e.data, updatedAt: t },
        });
      }),
    }));
  },

  setSelectedNode: (id: string | null) => {
    set({ selectedNodeId: id, selectedEdgeId: null, isPanelOpen: id !== null, editingArticle: null });
  },

  setSelectedEdge: (id: string | null) => {
    set({ selectedEdgeId: id, selectedNodeId: null, isPanelOpen: id !== null, editingArticle: null });
  },

  setIsPanelOpen: (open: boolean) => {
    set({ isPanelOpen: open, ...(open ? {} : { editingArticle: null }) });
  },

  setEditingArticle: (article: Article | null) => {
    set({ editingArticle: article });
  },

  setLeftPanelCollapsed: (collapsed: boolean) => {
    set({ leftPanelCollapsed: collapsed });
  },

  addArticle: (nodeId: string, article: Omit<Article, 'id' | 'createdAt' | 'updatedAt'>) => {
    const t = nowIso();
    const newArticle: Article = {
      ...article,
      id: uuidv4(),
      createdAt: t,
      updatedAt: t,
    };
    set((state) => ({
      nodes: state.nodes.map((n) =>
        n.id === nodeId
          ? { ...n, data: { ...n.data, articles: [...n.data.articles, newArticle], updatedAt: t } }
          : n
      ),
    }));
  },

  updateArticle: (nodeId: string, articleId: string, updates: Partial<Article>) => {
    const t = nowIso();
    set((state) => ({
      nodes: state.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        return {
          ...n,
          data: {
            ...n.data,
            articles: n.data.articles.map((a) => (a.id === articleId ? { ...a, ...updates, updatedAt: t } : a)),
            updatedAt: t,
          },
        };
      }),
    }));
  },

  deleteArticle: (nodeId: string, articleId: string) => {
    const t = nowIso();
    set((state) => ({
      nodes: state.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        return {
          ...n,
          data: {
            ...n.data,
            articles: n.data.articles.filter((a) => a.id !== articleId),
            updatedAt: t,
          },
        };
      }),
    }));
  },

  setViewport: (viewport: RFViewport) => {
    set({ viewport });
  },

  requestFocusNode: (nodeId: string) => {
    set({ focusNodeRequestId: nodeId });
  },

  clearFocusRequest: () => {
    set({ focusNodeRequestId: null });
  },
}));

export function useAutoSave() {
  const saveWorkspace = useKGStore((s) => s.saveWorkspace);
  const folders = useKGStore((s) => s.folders);
  const graphs = useKGStore((s) => s.graphs);
  const currentFolderId = useKGStore((s) => s.currentFolderId);
  const currentGraphId = useKGStore((s) => s.currentGraphId);
  const nodes = useKGStore((s) => s.nodes);
  const edges = useKGStore((s) => s.edges);
  const viewport = useKGStore((s) => s.viewport);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      saveWorkspace();
    }, 800);
    return () => clearTimeout(timeoutId);
  }, [folders, graphs, currentFolderId, currentGraphId, nodes, edges, viewport, saveWorkspace]);
}
