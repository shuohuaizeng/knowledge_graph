import { useEffect } from 'react';
import Toolbar from './components/Toolbar';
import LeftPanel from './components/LeftPanel';
import KnowledgeGraphCanvas from './components/KnowledgeGraphCanvas';
import NodeDetailPanel from './components/NodeDetailPanel';
import StatusBar from './components/StatusBar';
import { useKGStore, useAutoSave } from './store/kgStore';

function App() {
  useAutoSave();
  const loadWorkspace = useKGStore((s) => s.loadWorkspace);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  return (
    <div className="w-full h-full flex flex-col bg-gray-50">
      <Toolbar />
      <div className="flex-1 flex overflow-hidden relative">
        <LeftPanel />
        <div className="flex-1 relative overflow-hidden">
          <KnowledgeGraphCanvas />
        </div>
        <NodeDetailPanel />
      </div>
      <StatusBar />
    </div>
  );
}

export default App;
