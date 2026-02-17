import { useState, useEffect } from 'react';
import { gameEvents } from '@game/events';
import type { LevelDefinition, Collectible } from '@levels/schema';
import './CollectiblesHUD.css';

interface CollectiblesHUDProps {
  level: LevelDefinition | null;
}

export function CollectiblesHUD({ level }: CollectiblesHUDProps) {
  const [collected, setCollected] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Reset on level load
    const unsubLevel = gameEvents.on('level:loaded', () => {
      setCollected(new Set());
    });

    // Reset on player reset
    const unsubReset = gameEvents.on('player:reset', () => {
      setCollected(new Set());
    });

    // Track collected items
    const unsubComplete = gameEvents.on('execution:complete', (result) => {
      if (result.collectiblesGathered.length > 0) {
        setCollected(new Set(result.collectiblesGathered));
      }
    });

    return () => {
      unsubLevel();
      unsubReset();
      unsubComplete();
    };
  }, []);

  if (!level?.collectibles || level.collectibles.length === 0) {
    return null;
  }

  const collectibles = level.collectibles;
  const totalCount = collectibles.length;
  const collectedCount = collected.size;

  // Group by type
  const byType = collectibles.reduce<Record<string, Collectible[]>>((acc, item) => {
    if (!acc[item.type]) acc[item.type] = [];
    acc[item.type].push(item);
    return acc;
  }, {});

  const isRequired = level.constraints?.collectAll === true;

  return (
    <div className="collectibles-hud">
      <div className="hud-header">
        <span className="hud-title">Collectibles</span>
        <span className="hud-count">
          {collectedCount}/{totalCount}
          {isRequired && <span className="required-badge">Required</span>}
        </span>
      </div>

      <div className="hud-items">
        {Object.entries(byType).map(([type, items]) => (
          <div key={type} className="hud-type-group">
            <CollectibleIcon type={type} />
            <div className="hud-dots">
              {items.map((item) => (
                <span
                  key={item.id}
                  className={`hud-dot ${collected.has(item.id) ? 'collected' : ''}`}
                  title={item.id}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function CollectibleIcon({ type }: { type: string }) {
  const icons: Record<string, string> = {
    book: '📖',
    terminal: '💻',
    star: '⭐',
  };

  return <span className="hud-icon">{icons[type] ?? '❓'}</span>;
}

