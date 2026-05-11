import { useState, useCallback } from 'react';
import { useKGStore } from '../store/kgStore';
import { CONNECTION_COLORS } from '../types';

export default function NodeDetailPanel() {
  const {
    selectedNodeId,
    selectedEdgeId,
    isPanelOpen,
    setIsPanelOpen,
    nodes,
    edges,
    updateNodeData,
    deleteNode,
    updateEdgeData,
    deleteEdge,
    addArticle,
    updateArticle,
    deleteArticle,
    setEditingArticle,
    editingArticle,
  } = useKGStore();

  const [isAddingArticle, setIsAddingArticle] = useState(false);
  const [newArticleTitle, setNewArticleTitle] = useState('');

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;
  const selectedEdge = edges.find((e) => e.id === selectedEdgeId) || null;

  const handleClose = useCallback(() => {
    setIsPanelOpen(false);
    setEditingArticle(null);
  }, [setIsPanelOpen, setEditingArticle]);

  const handleDeleteNode = useCallback(() => {
    if (selectedNode && confirm(`确定删除节点「${selectedNode.data.title}」吗？相关连线也会被删除。`)) {
      deleteNode(selectedNode.id);
    }
  }, [selectedNode, deleteNode]);

  const handleDeleteEdge = useCallback(() => {
    if (selectedEdge && confirm('确定删除此连线吗？')) {
      deleteEdge(selectedEdge.id);
    }
  }, [selectedEdge, deleteEdge]);

  const handleAddArticle = useCallback(() => {
    if (selectedNode && newArticleTitle.trim()) {
      addArticle(selectedNode.id, {
        title: newArticleTitle.trim(),
        content: '',
        tags: [],
      });
      setNewArticleTitle('');
      setIsAddingArticle(false);
    }
  }, [selectedNode, newArticleTitle, addArticle]);

  if (!isPanelOpen) return null;

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col shadow-lg z-50">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between bg-gray-50">
        <h3 className="font-semibold text-gray-800">
          {selectedNode ? '节点详情' : '连线详情'}
        </h3>
        <button
          onClick={handleClose}
          className="p-1 text-gray-500 hover:bg-gray-200 rounded transition-all"
        >
          ✕
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {selectedNode && !editingArticle && (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">节点标题</label>
              <input
                type="text"
                value={selectedNode.data.title}
                onChange={(e) => updateNodeData(selectedNode.id, { title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">背景色</label>
              <div className="flex gap-2">
                {['linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
                  'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
                  'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
                  'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
                ].map((bg, i) => (
                  <button
                    key={i}
                    onClick={() => updateNodeData(selectedNode.id, { backgroundColor: bg })}
                    className={`w-8 h-8 rounded-lg border-2 ${selectedNode.data.backgroundColor === bg ? 'border-blue-500' : 'border-transparent'}`}
                    style={{ background: bg }}
                  />
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">边框色</label>
              <div className="flex gap-2 flex-wrap">
                {['#764ba2', '#f5576c', '#00f2fe', '#38f9d7', '#fee140', '#FF6B6B', '#4ECDC4', '#95E879'].map((color) => (
                  <button
                    key={color}
                    onClick={() => updateNodeData(selectedNode.id, { borderColor: color })}
                    className={`w-8 h-8 rounded-lg border-2 ${selectedNode.data.borderColor === color ? 'border-blue-500' : 'border-gray-200'}`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>

            <div className="mb-4 pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-medium text-gray-700">关联文章</label>
                <button
                  onClick={() => setIsAddingArticle(true)}
                  className="text-sm text-blue-500 hover:text-blue-600"
                >
                  + 添加
                </button>
              </div>

              {isAddingArticle && (
                <div className="mb-3 p-3 bg-gray-50 rounded-lg">
                  <input
                    type="text"
                    placeholder="文章标题..."
                    value={newArticleTitle}
                    onChange={(e) => setNewArticleTitle(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddArticle()}
                    className="w-full px-3 py-2 border border-gray-300 rounded mb-2 text-sm"
                    autoFocus
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleAddArticle}
                      className="px-3 py-1 bg-blue-500 text-white rounded text-sm"
                    >
                      添加
                    </button>
                    <button
                      onClick={() => { setIsAddingArticle(false); setNewArticleTitle(''); }}
                      className="px-3 py-1 bg-gray-200 text-gray-700 rounded text-sm"
                    >
                      取消
                    </button>
                  </div>
                </div>
              )}

              {selectedNode.data.articles.length === 0 ? (
                <p className="text-sm text-gray-400 italic">暂无关联文章</p>
              ) : (
                <div className="space-y-2">
                  {selectedNode.data.articles.map((article) => (
                    <div
                      key={article.id}
                      className="p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100 transition-all"
                      onClick={() => setEditingArticle(article)}
                    >
                      <div className="font-medium text-gray-800 truncate">{article.title}</div>
                      <div className="text-xs text-gray-500 mt-1">
                        {article.content.length > 50
                          ? article.content.substring(0, 50) + '...'
                          : article.content || '暂无内容'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200">
              <button
                onClick={handleDeleteNode}
                className="w-full px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all"
              >
                🗑️ 删除节点
              </button>
            </div>
          </>
        )}

        {selectedEdge && !selectedNode && (
          <>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">关系名称</label>
              <input
                type="text"
                value={selectedEdge.data?.name || ''}
                onChange={(e) => updateEdgeData(selectedEdge.id, { name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                autoFocus
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">关系类型</label>
              <input
                type="text"
                value={selectedEdge.data?.type || ''}
                onChange={(e) => updateEdgeData(selectedEdge.id, { type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
            </div>

            <div className="mb-4 grid grid-cols-2 gap-2">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">权重</label>
                <input
                  type="number"
                  value={selectedEdge.data?.weight ?? ''}
                  onChange={(e) =>
                    updateEdgeData(selectedEdge.id, { weight: e.target.value === '' ? undefined : Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                  placeholder="可选"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">线宽</label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={selectedEdge.data?.thickness ?? 2}
                  onChange={(e) => updateEdgeData(selectedEdge.id, { thickness: Number(e.target.value) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">连线颜色</label>
              <div className="grid grid-cols-4 gap-2">
                {CONNECTION_COLORS.map(({ name, color }) => (
                  <button
                    key={color}
                    onClick={() => updateEdgeData(selectedEdge.id, { color })}
                    className={`w-10 h-10 rounded-lg border-2 ${selectedEdge.data?.color === color ? 'border-blue-500' : 'border-gray-200'}`}
                    style={{ backgroundColor: color }}
                    title={name}
                  />
                ))}
              </div>
            </div>

            <div className="mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedEdge.data?.arrow ?? true}
                  onChange={(e) => updateEdgeData(selectedEdge.id, { arrow: e.target.checked })}
                  className="w-4 h-4 text-blue-500"
                />
                <span className="text-sm text-gray-700">显示箭头</span>
              </label>
            </div>

            <div className="mb-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selectedEdge.data?.bidirectional ?? false}
                  onChange={(e) => updateEdgeData(selectedEdge.id, { bidirectional: e.target.checked })}
                  className="w-4 h-4 text-blue-500"
                />
                <span className="text-sm text-gray-700">双向连接</span>
              </label>
            </div>

            <div className="mt-6 pt-4 border-t border-gray-200">
              <button
                onClick={handleDeleteEdge}
                className="w-full px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all"
              >
                🗑️ 删除连线
              </button>
            </div>
          </>
        )}

        {editingArticle && selectedNode && (
          <ArticleEditor
            article={editingArticle}
            nodeId={selectedNode.id}
            onClose={() => setEditingArticle(null)}
          />
        )}
      </div>
    </div>
  );
}

interface ArticleEditorProps {
  article: {
    id: string;
    title: string;
    content: string;
    tags: string[];
  };
  nodeId: string;
  onClose: () => void;
}

function ArticleEditor({ article, nodeId, onClose }: ArticleEditorProps) {
  const { updateArticle, deleteArticle } = useKGStore();
  const [title, setTitle] = useState(article.title);
  const [content, setContent] = useState(article.content);
  const [tags, setTags] = useState(article.tags.join(', '));

  const handleSave = useCallback(() => {
    updateArticle(nodeId, article.id, {
      title: title.trim(),
      content,
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
    });
    onClose();
  }, [title, content, tags, nodeId, article.id, updateArticle, onClose]);

  const handleDelete = useCallback(() => {
    if (confirm('确定删除这篇文章吗？')) {
      deleteArticle(nodeId, article.id);
      onClose();
    }
  }, [nodeId, article.id, deleteArticle, onClose]);

  return (
    <div>
      <div className="mb-4">
        <button onClick={onClose} className="text-sm text-blue-500 hover:text-blue-600">
          ← 返回节点详情
        </button>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">文章标题</label>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
        />
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">内容 (支持 Markdown)</label>
        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          rows={12}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none font-mono text-sm"
          placeholder="在此输入文章内容..."
        />
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">标签 (用逗号分隔)</label>
        <input
          type="text"
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400"
          placeholder="标签1, 标签2, ..."
        />
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleSave}
          className="flex-1 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-all"
        >
          💾 保存
        </button>
        <button
          onClick={handleDelete}
          className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-all"
        >
          🗑️
        </button>
      </div>
    </div>
  );
}
