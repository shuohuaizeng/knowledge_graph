import { memo, useCallback, useState } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { useKGStore } from '../store/kgStore';
import type { GraphNodeData } from '../types';

function FloatingNode({ id, data, selected }: NodeProps<GraphNodeData>) {
  const [isHovered, setIsHovered] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(data.title);
  const { updateNodeData, setSelectedNode } = useKGStore();

  const handleDoubleClick = useCallback(() => {
    setIsEditing(true);
    setEditTitle(data.title);
  }, [data.title]);

  const handleBlur = useCallback(() => {
    setIsEditing(false);
    if (editTitle.trim() && editTitle !== data.title) {
      updateNodeData(id, { title: editTitle.trim() });
    }
  }, [editTitle, data.title, id, updateNodeData]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleBlur();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
      setEditTitle(data.title);
    }
  }, [handleBlur, data.title]);

  const handleClick = useCallback(() => {
    if (!isEditing) {
      setSelectedNode(id);
    }
  }, [id, isEditing, setSelectedNode]);

  const scale = isHovered ? 1.05 : 1;
  const shadowIntensity = isHovered ? 'floating-hover' : 'floating';

  return (
    <div
      className={`relative rounded-xl transition-all duration-200 cursor-pointer
        ${selected ? 'ring-4 ring-blue-400 ring-offset-2' : ''}
      `}
      style={{
        width: data.width,
        height: data.height,
        background: data.backgroundColor,
        border: `2px solid ${data.borderColor}`,
        boxShadow: `0 8px 32px rgba(0, 0, 0, ${isHovered ? 0.18 : 0.12})`,
        transform: `scale(${scale})`,
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    >
      <Handle id="in-top" type="target" position={Position.Top} className="!w-3 !h-3 !bg-gray-400 !border-0" />
      <Handle id="out-bottom" type="source" position={Position.Bottom} className="!w-3 !h-3 !bg-gray-400 !border-0" />
      <Handle id="in-left" type="target" position={Position.Left} className="!w-3 !h-3 !bg-gray-400 !border-0" />
      <Handle id="out-right" type="source" position={Position.Right} className="!w-3 !h-3 !bg-gray-400 !border-0" />

      <div className="flex flex-col items-center justify-center h-full p-2 text-white">
        {isEditing ? (
          <input
            type="text"
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className="w-full px-2 py-1 text-sm text-center text-white bg-transparent bg-opacity-50 border border-white rounded outline-none"
            autoFocus
          />
        ) : (
          <span className="text-sm font-medium text-center break-words line-clamp-2">
            {data.title}
          </span>
        )}
        {data.articles.length > 0 && (
          <span className="mt-1 text-xs opacity-75">
            {data.articles.length} 篇文章
          </span>
        )}
      </div>
    </div>
  );
}

export default memo(FloatingNode);
