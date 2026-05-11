import { useCallback, useEffect, useRef } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  type Connection,
  ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useKGStore } from '../store/kgStore';
import FloatingNode from './FloatingNode';
import type { GraphNodeData } from '../types';

const nodeTypes = {
  floatingNode: FloatingNode,
};

export default function KnowledgeGraphCanvas() {
  const {
    nodes,
    edges,
    addNode,
    deleteNode,
    deleteEdge,
    setSelectedNode,
    setSelectedEdge,
    setViewport,
    loadWorkspace,
    applyNodeChanges,
    applyEdgeChanges,
    addEdgeFromConnection,
    reconnectEdge,
    viewport,
    focusNodeRequestId,
    clearFocusRequest,
  } = useKGStore();

  const instanceRef = useRef<ReactFlowInstance | null>(null);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const onConnect = useCallback(
    (params: Connection) => {
      addEdgeFromConnection(params);
    },
    [addEdgeFromConnection]
  );

  const onNodeClick = useCallback(
    (_: React.MouseEvent, node: { id: string }) => {
      setSelectedNode(node.id);
    },
    [setSelectedNode]
  );

  const onEdgeClick = useCallback(
    (_: React.MouseEvent, edge: { id: string }) => {
      setSelectedEdge(edge.id);
    },
    [setSelectedEdge]
  );

  const onPaneClick = useCallback(() => {
    setSelectedNode(null);
    setSelectedEdge(null);
  }, [setSelectedNode, setSelectedEdge]);

  const onNodesDelete = useCallback(
    (deletedNodes: Array<{ id: string }>) => {
      deletedNodes.forEach((node) => deleteNode(node.id));
    },
    [deleteNode]
  );

  const onEdgesDelete = useCallback(
    (deletedEdges: Array<{ id: string }>) => {
      deletedEdges.forEach((edge) => deleteEdge(edge.id));
    },
    [deleteEdge]
  );

  const onMoveEnd = useCallback(
    (_: unknown, viewport: { x: number; y: number; zoom: number }) => {
      setViewport(viewport);
    },
    [setViewport]
  );

  const onInit = useCallback((instance: ReactFlowInstance) => {
    instanceRef.current = instance;
    instance.setViewport({ x: viewport.x, y: viewport.y, zoom: viewport.zoom });
  }, [viewport.x, viewport.y, viewport.zoom]);

  useEffect(() => {
    const instance = instanceRef.current;
    if (!instance) return;
    instance.setViewport({ x: viewport.x, y: viewport.y, zoom: viewport.zoom });
  }, [viewport.x, viewport.y, viewport.zoom]);

  const onDoubleClick = useCallback(
    (event: React.MouseEvent) => {
      const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
      const screen = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      const instance = instanceRef.current;
      const pos = instance ? instance.project(screen) : screen;
      addNode(pos.x, pos.y);
    },
    [addNode]
  );

  useEffect(() => {
    if (!focusNodeRequestId) return;
    const instance = instanceRef.current;
    if (!instance) return;
    const node = nodes.find((n) => n.id === focusNodeRequestId);
    if (!node) return;
    instance.fitView({ nodes: [{ id: node.id }], padding: 0.6, duration: 250 });
    clearFocusRequest();
  }, [focusNodeRequestId, nodes, clearFocusRequest]);

  const isEmpty = nodes.length === 0;

  return (
    <div className="w-full h-full">
      {isEmpty && (
        <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
          <div className="text-center pointer-events-auto">
            <div className="mb-4 text-6xl">🧠</div>
            <h2 className="mb-2 text-2xl font-bold text-gray-700">开始创建你的知识图谱</h2>
            <p className="mb-4 text-gray-500">点击上方「新建节点」按钮，或双击画布任意位置创建第一个节点</p>
          </div>
        </div>
      )}
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={applyNodeChanges}
        onEdgesChange={applyEdgeChanges}
        onConnect={onConnect}
        onNodeClick={onNodeClick}
        onEdgeClick={onEdgeClick}
        onEdgeDoubleClick={onEdgeClick}
        onEdgeUpdate={(oldEdge, newConnection) => reconnectEdge(oldEdge.id, newConnection)}
        isValidConnection={(c) => !!c.source && !!c.target && c.source !== c.target}
        onPaneClick={onPaneClick}
        onNodesDelete={onNodesDelete}
        onEdgesDelete={onEdgesDelete}
        onMoveEnd={onMoveEnd}
        onInit={onInit}
        onDoubleClick={onDoubleClick}
        nodeTypes={nodeTypes}
        snapToGrid
        snapGrid={[20, 20]}
        minZoom={0.25}
        maxZoom={4}
        deleteKeyCode={['Backspace', 'Delete']}
        className="bg-gray-50"
      >
        <Background
          variant={BackgroundVariant.Dots}
          gap={20}
          size={1}
          color="#E0E0E0"
        />
        <Controls
          showZoom
          showFitView
          showInteractive={false}
          className="bg-white rounded-lg shadow-md"
        />
        <MiniMap
          nodeColor={(node) => (node.data as GraphNodeData).borderColor || '#764ba2'}
          maskColor="rgba(0, 0, 0, 0.1)"
          className="bg-white rounded-lg shadow-md"
        />
      </ReactFlow>
    </div>
  );
}
