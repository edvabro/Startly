import { useState, useCallback } from 'react';
import { GameCanvas } from '@ui/GameCanvas';
import { EditorPanel } from '@ui/EditorPanel';
import { TitleScreen } from '@ui/TitleScreen';
import './App.css';

export function App() {
  const [showTitle, setShowTitle] = useState(true);

  const handleStart = useCallback(() => {
    setShowTitle(false);
  }, []);

  return (
    <>
      {showTitle && <TitleScreen onStart={handleStart} />}

      <div className={`app-layout ${showTitle ? 'hidden' : ''}`}>
        <main className="game-section">
          <GameCanvas />
        </main>
        <aside className="editor-section">
          <EditorPanel />
        </aside>
      </div>
    </>
  );
}
