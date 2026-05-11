import { useCallback, useRef } from 'react';
import { useKGStore } from '../store/kgStore';

export default function Toolbar() {
  const {
    graphs,
    currentGraphId,
    nodes,
    edges,
    addNode,
    saveWorkspace,
    exportWorkspace,
    importWorkspace,
  } = useKGStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentGraphName = graphs.find((g) => g.id === currentGraphId)?.name || 'workspace';

  const handleAddNode = useCallback(() => {
    const x = Math.random() * 400 + 100;
    const y = Math.random() * 300 + 100;
    addNode(x, y);
  }, [addNode]);

  const handleSave = useCallback(() => {
    saveWorkspace();
    alert('已保存！');
  }, [saveWorkspace]);

  const handleExport = useCallback(() => {
    const jsonStr = exportWorkspace();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentGraphName || 'knowledge-graph'}.workspace.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [exportWorkspace, currentGraphName]);

  const handleImportClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          const content = event.target?.result as string;
          if (!confirm('导入会覆盖当前本地数据，确定继续吗？')) return;
          try {
            importWorkspace(content);
          } catch {
            alert('导入失败：文件格式不正确。');
          }
        };
        reader.readAsText(file);
      }
      e.target.value = '';
    },
    [importWorkspace]
  );

  const handleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else {
      document.exitFullscreen();
    }
  }, []);

  return (
    <div className="h-14 bg-white border-b border-gray-200 flex items-center px-4 gap-2 shadow-sm">
      <button
        onClick={handleAddNode}
        className="px-4 py-2 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg font-medium hover:from-blue-600 hover:to-purple-600 transition-all shadow-md hover:shadow-lg"
      >
        + 新建节点
      </button>

      <div className="w-px h-8 bg-gray-300 mx-2" />

      <button
        onClick={handleSave}
        className="px-3 py-2 bg-green-500 text-white rounded-lg font-medium hover:bg-green-600 transition-all"
      >
        💾 保存
      </button>

      <button
        onClick={handleExport}
        className="px-3 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-all"
      >
        📤 导出
      </button>

      <button
        onClick={handleImportClick}
        className="px-3 py-2 bg-orange-500 text-white rounded-lg font-medium hover:bg-orange-600 transition-all"
      >
        📥 导入
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="flex-1" />

      <div className="text-sm text-gray-600">
        {nodes.length} 个节点 | {edges.length} 条连线
      </div>

      <button
        onClick={handleFullscreen}
        className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-all"
      >
        ⛶ 全屏
      </button>
    </div>
  );
}
