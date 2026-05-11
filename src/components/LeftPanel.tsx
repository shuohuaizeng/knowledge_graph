import { useMemo, useState } from 'react';
import { useKGStore } from '../store/kgStore';

export default function LeftPanel() {
  const {
    folders,
    graphs,
    currentFolderId,
    currentGraphId,
    nodes,
    leftPanelCollapsed,
    setLeftPanelCollapsed,
    selectFolder,
    selectGraph,
    createFolder,
    renameFolder,
    deleteFolder,
    createGraph,
    renameGraph,
    deleteGraph,
    setSelectedNode,
    requestFocusNode,
  } = useKGStore();
  const [searchTerm, setSearchTerm] = useState('');

  const folderChildren = useMemo(() => {
    const map = new Map<string | null, typeof folders>();
    for (const f of folders) {
      const list = map.get(f.parentId) || [];
      list.push(f);
      map.set(f.parentId, list);
    }
    for (const [k, list] of map) {
      list.sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
      map.set(k, list);
    }
    return map;
  }, [folders]);

  const graphsInFolder = useMemo(() => {
    if (!currentFolderId) return [];
    return graphs.filter((g) => g.folderId === currentFolderId).slice().sort((a, b) => a.name.localeCompare(b.name));
  }, [graphs, currentFolderId]);

  const filteredNodes = useMemo(() => {
    const list = nodes;
    if (!searchTerm.trim()) return list;
    const term = searchTerm.toLowerCase();
    return list.filter((n) => {
      const title = n.data.title.toLowerCase();
      if (title.includes(term)) return true;
      return n.data.articles.some((a) => a.title.toLowerCase().includes(term));
    });
  }, [nodes, searchTerm]);

  const ensureFolderSelected = useMemo(() => {
    if (currentFolderId) return currentFolderId;
    return folders[0]?.id || null;
  }, [currentFolderId, folders]);

  const handleCreateRootFolder = () => {
    const name = prompt('文件夹名称：', '新建文件夹');
    if (name === null) return;
    const id = createFolder(name, null);
    selectFolder(id);
  };

  const handleCreateSubFolder = () => {
    if (!ensureFolderSelected) return;
    const name = prompt('子文件夹名称：', '新建子文件夹');
    if (name === null) return;
    const id = createFolder(name, ensureFolderSelected);
    selectFolder(id);
  };

  const handleCreateGraph = () => {
    const folderId = ensureFolderSelected;
    if (!folderId) return;
    const name = prompt('图谱名称：', '新建图谱');
    if (name === null) return;
    createGraph(folderId, name);
  };

  const renderFolder = (folderId: string, depth: number) => {
    const folder = folders.find((f) => f.id === folderId);
    if (!folder) return null;
    const isActive = ensureFolderSelected === folderId;
    const children = folderChildren.get(folderId) || [];

    return (
      <div key={folderId}>
        <div
          className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer hover:bg-gray-100 ${
            isActive ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
          }`}
          style={{ paddingLeft: 8 + depth * 14 }}
          onClick={() => selectFolder(folderId)}
        >
          <span className="flex-1 truncate">{folder.name}</span>
          <button
            className="px-1 text-xs text-gray-500 hover:text-gray-800"
            onClick={(e) => {
              e.stopPropagation();
              const name = prompt('重命名文件夹：', folder.name);
              if (name === null) return;
              renameFolder(folder.id, name);
            }}
            title="重命名"
          >
            ✎
          </button>
          <button
            className="px-1 text-xs text-gray-500 hover:text-red-600"
            onClick={(e) => {
              e.stopPropagation();
              if (!confirm('确定删除该文件夹吗？（必须为空）')) return;
              const ok = deleteFolder(folder.id);
              if (!ok) alert('文件夹非空，无法删除。请先删除/移动子文件夹或图谱。');
            }}
            title="删除"
          >
            🗑
          </button>
        </div>
        {children.length > 0 && <div>{children.map((c) => renderFolder(c.id, depth + 1))}</div>}
      </div>
    );
  };

  if (leftPanelCollapsed) {
    return (
      <div className="w-12 bg-gray-100 border-r border-gray-200 flex flex-col items-center py-4">
        <button
          onClick={() => setLeftPanelCollapsed(false)}
          className="p-2 text-gray-600 hover:bg-gray-200 rounded-lg transition-all"
          title="展开面板"
        >
          ☰
        </button>
      </div>
    );
  }

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-3 border-b border-gray-200 flex items-center justify-between">
        <h2 className="font-semibold text-gray-700">资源</h2>
        <button
          onClick={() => setLeftPanelCollapsed(true)}
          className="p-1 text-gray-500 hover:bg-gray-100 rounded transition-all"
          title="折叠面板"
        >
          ◀
        </button>
      </div>

      <div className="p-3 border-b border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-semibold text-gray-500">文件夹</div>
          <div className="flex gap-1">
            <button
              onClick={handleCreateRootFolder}
              className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded"
              title="新建根文件夹"
            >
              + 根
            </button>
            <button
              onClick={handleCreateSubFolder}
              className="px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded"
              title="新建子文件夹"
              disabled={!ensureFolderSelected}
            >
              + 子
            </button>
          </div>
        </div>
        <div className="max-h-40 overflow-y-auto pr-1">
          {(folderChildren.get(null) || []).map((f) => renderFolder(f.id, 0))}
        </div>
      </div>

      <div className="p-3 border-b border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <div className="text-xs font-semibold text-gray-500">图谱</div>
          <button
            onClick={handleCreateGraph}
            className="px-2 py-1 text-xs bg-blue-500 text-white hover:bg-blue-600 rounded"
            disabled={!ensureFolderSelected}
          >
            + 新建
          </button>
        </div>
        {graphsInFolder.length === 0 ? (
          <div className="text-xs text-gray-400 italic">该文件夹暂无图谱</div>
        ) : (
          <div className="space-y-1">
            {graphsInFolder.map((g) => {
              const active = g.id === currentGraphId;
              return (
                <div
                  key={g.id}
                  className={`flex items-center gap-2 px-2 py-1 rounded cursor-pointer hover:bg-gray-100 ${
                    active ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                  }`}
                  onClick={() => selectGraph(g.id)}
                >
                  <span className="flex-1 truncate">{g.name}</span>
                  <button
                    className="px-1 text-xs text-gray-500 hover:text-gray-800"
                    onClick={(e) => {
                      e.stopPropagation();
                      const name = prompt('重命名图谱：', g.name);
                      if (name === null) return;
                      renameGraph(g.id, name);
                    }}
                    title="重命名"
                  >
                    ✎
                  </button>
                  <button
                    className="px-1 text-xs text-gray-500 hover:text-red-600"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!confirm('确定删除该图谱吗？')) return;
                      deleteGraph(g.id);
                    }}
                    title="删除"
                  >
                    🗑
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="p-3">
          <div className="text-xs font-semibold text-gray-500 mb-2">节点</div>
          <input
            type="text"
            placeholder="搜索节点或文章..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
          />
        </div>
        <div className="px-2 pb-3">
          {filteredNodes.length === 0 ? (
            <div className="p-4 text-center text-gray-500 text-sm">{searchTerm ? '未找到匹配的节点' : '暂无节点'}</div>
          ) : (
            filteredNodes.map((node) => (
              <div
                key={node.id}
                onClick={() => {
                  setSelectedNode(node.id);
                  requestFocusNode(node.id);
                }}
                className="p-3 mb-2 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-all border-l-4"
                style={{ borderLeftColor: node.data.borderColor }}
              >
                <div className="font-medium text-gray-800 truncate">{node.data.title}</div>
                <div className="text-xs text-gray-500 mt-1">{node.data.articles.length} 篇文章</div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
