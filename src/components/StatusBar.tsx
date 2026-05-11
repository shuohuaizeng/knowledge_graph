import { useKGStore } from '../store/kgStore';

export default function StatusBar() {
  const { nodes, edges, viewport, selectedNodeId, selectedEdgeId } = useKGStore();

  const zoomPercent = Math.round(viewport.zoom * 100);

  return (
    <div className="h-8 bg-gray-100 border-t border-gray-200 flex items-center px-4 text-xs text-gray-600">
      <span>节点: {nodes.length}</span>
      <span className="mx-3">|</span>
      <span>连线: {edges.length}</span>
      <span className="mx-3">|</span>
      <span>缩放: {zoomPercent}%</span>
      <span className="mx-3">|</span>
      <span>位置: ({Math.round(viewport.x)}, {Math.round(viewport.y)})</span>
      <div className="flex-1" />
      {selectedNodeId && (
        <span className="text-blue-600">已选中节点</span>
      )}
      {selectedEdgeId && (
        <span className="text-green-600">已选中连线</span>
      )}
    </div>
  );
}
