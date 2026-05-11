export interface Article {
  id: string;
  title: string;
  content: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Port {
  id: string;
  name: string;
  direction: 'in' | 'out';
}

export interface GraphNodeData {
  title: string;
  width: number;
  height: number;
  backgroundColor: string;
  borderColor: string;
  articles: Article[];
  ports: Port[];
  createdAt: string;
  updatedAt: string;
}

export interface Viewport {
  x: number;
  y: number;
  zoom: number;
}

export interface GraphEdgeData {
  name: string;
  type: string;
  weight?: number;
  color: string;
  thickness: number;
  arrow: boolean;
  bidirectional: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export interface GraphMeta {
  id: string;
  folderId: string;
  name: string;
  thumbnail?: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceV2 {
  version: 2;
  folders: Folder[];
  graphs: GraphMeta[];
  currentFolderId: string | null;
  currentGraphId: string | null;
  graphStates: Record<
    string,
    {
      nodes: import('reactflow').Node<GraphNodeData>[];
      edges: import('reactflow').Edge<GraphEdgeData>[];
      viewport: Viewport;
      updatedAt: string;
    }
  >;
}

export const CONNECTION_COLORS = [
  { name: '红色-对立/冲突', color: '#FF6B6B' },
  { name: '蓝色-包含/从属', color: '#4ECDC4' },
  { name: '绿色-因果/递进', color: '#95E879' },
  { name: '黄色-相关/并列', color: '#FFE66D' },
  { name: '紫色-转化/演变', color: '#A66CFF' },
  { name: '橙色-依赖/前提', color: '#FFB347' },
  { name: '粉色-对比/类比', color: '#FFB8D0' },
  { name: '灰色-一般关联', color: '#B8B8B8' },
] as const;
