import { useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import { createGameConfig } from '@game/config';
import './GameCanvas.css';

export function GameCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (containerRef.current === null || gameRef.current !== null) {
      return;
    }

    const config = createGameConfig();
    const game = new Phaser.Game({
      ...config,
      parent: containerRef.current,
      callbacks: {
        postBoot: () => {
          setIsLoading(false);
        },
      },
    });

    gameRef.current = game;

    // Expose for debugging in dev mode
    if (import.meta.env.DEV) {
      (window as unknown as { game: Phaser.Game }).game = game;
    }

    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div className="game-canvas-wrapper">
      {isLoading && (
        <div className="game-loading">
          <span>Loading…</span>
        </div>
      )}
      <div ref={containerRef} className="game-canvas-container" />
    </div>
  );
}

