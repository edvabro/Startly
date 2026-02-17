import type { ExecutionResult } from '@levels/types';
import type { LevelDefinition } from '@levels/schema';

/** Game event types */
export type GameEventType =
  | 'execution:start'
  | 'execution:step'
  | 'execution:complete'
  | 'execution:error'
  | 'level:loaded'
  | 'player:reset'
  | 'collectible:picked';

/** Event payloads */
export interface GameEventPayloads {
  'execution:start': { totalSteps: number };
  'execution:step': { step: number; totalSteps: number };
  'execution:complete': ExecutionResult;
  'execution:error': { message: string; step: number };
  'level:loaded': { level: LevelDefinition };
  'player:reset': undefined;
  'collectible:picked': { id: string; type: string };
}

type GameEventCallback<T extends GameEventType> = (
  payload: GameEventPayloads[T]
) => void;

/** Simple event emitter for game <-> UI communication */
class GameEventEmitter {
  private listeners = new Map<string, Set<GameEventCallback<GameEventType>>>();

  on<T extends GameEventType>(
    event: T,
    callback: GameEventCallback<T>
  ): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    const callbacks = this.listeners.get(event)!;
    callbacks.add(callback as GameEventCallback<GameEventType>);

    return () => {
      callbacks.delete(callback as GameEventCallback<GameEventType>);
    };
  }

  emit<T extends GameEventType>(event: T, payload: GameEventPayloads[T]): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((callback) => callback(payload));
    }
  }

  off<T extends GameEventType>(
    event: T,
    callback: GameEventCallback<T>
  ): void {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.delete(callback as GameEventCallback<GameEventType>);
    }
  }
}

export const gameEvents = new GameEventEmitter();
