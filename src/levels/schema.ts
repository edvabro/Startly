export type CollectibleType = 'book' | 'terminal';

export interface GridPosition {
  x: number;
  y: number;
}

export interface Collectible {
  type: CollectibleType;
  x: number;
  y: number;
  id: string;
}

export interface LevelConstraints {
  maxSteps?: number;
  maxLines?: number; // Maximum number of lines allowed (non-empty, non-comment lines)
  requiredCollectibles?: string[];
  collectAll?: boolean;
}

export interface LevelDefinition {
  id: string;
  number: number;
  title: string;
  description: string;
  learningTarget: string;
  grid: {
    width: number;
    height: number;
  };
  playerStart: GridPosition;
  exit: GridPosition;
  walls: GridPosition[];
  doors?: Door[];
  buttons?: Button[];
  collectibles?: Collectible[];
  constraints?: LevelConstraints;
  starterCode: string;
  hints?: string[];
}

export interface Door {
  id: string;
  x: number;
  y: number;
  startsOpen?: boolean;
}

export interface Button {
  id: string;
  x: number;
  y: number;
  opens: string[];
}

export interface LevelState {
  definition: LevelDefinition;
  collectedItems: Set<string>;
  stepsTaken: number;
  isComplete: boolean;
  openDoors: Set<string>;
  pressedButtons: Set<string>;
}

export function validateLevelDefinition(obj: unknown): obj is LevelDefinition {
  if (typeof obj !== 'object' || obj === null) return false;

  const level = obj as Record<string, unknown>;

  if (typeof level.id !== 'string') return false;
  if (typeof level.number !== 'number') return false;
  if (typeof level.title !== 'string') return false;
  if (typeof level.description !== 'string') return false;
  if (typeof level.learningTarget !== 'string') return false;
  if (typeof level.starterCode !== 'string') return false;

  if (typeof level.grid !== 'object' || level.grid === null) return false;
  const grid = level.grid as Record<string, unknown>;
  if (typeof grid.width !== 'number' || typeof grid.height !== 'number') return false;

  if (!isGridPosition(level.playerStart)) return false;
  if (!isGridPosition(level.exit)) return false;
  if (!Array.isArray(level.walls)) return false;
  if (!level.walls.every(isGridPosition)) return false;

  if (level.doors !== undefined) {
    if (!Array.isArray(level.doors)) return false;
    if (!level.doors.every(isDoor)) return false;
  }

  if (level.buttons !== undefined) {
    if (!Array.isArray(level.buttons)) return false;
    if (!level.buttons.every(isButton)) return false;
  }

  if (level.collectibles !== undefined) {
    if (!Array.isArray(level.collectibles)) return false;
    if (!level.collectibles.every(isCollectible)) return false;
  }

  return true;
}

function isGridPosition(obj: unknown): obj is GridPosition {
  if (typeof obj !== 'object' || obj === null) return false;
  const pos = obj as Record<string, unknown>;
  return typeof pos.x === 'number' && typeof pos.y === 'number';
}

function isCollectible(obj: unknown): obj is Collectible {
  if (typeof obj !== 'object' || obj === null) return false;
  const item = obj as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.x === 'number' &&
    typeof item.y === 'number' &&
    (item.type === 'book' || item.type === 'terminal')
  );
}

function isDoor(obj: unknown): obj is Door {
  if (typeof obj !== 'object' || obj === null) return false;
  const door = obj as Record<string, unknown>;
  if (typeof door.id !== 'string') return false;
  if (typeof door.x !== 'number') return false;
  if (typeof door.y !== 'number') return false;
  if (door.startsOpen !== undefined && typeof door.startsOpen !== 'boolean') return false;
  return true;
}

function isButton(obj: unknown): obj is Button {
  if (typeof obj !== 'object' || obj === null) return false;
  const btn = obj as Record<string, unknown>;
  if (typeof btn.id !== 'string') return false;
  if (typeof btn.x !== 'number') return false;
  if (typeof btn.y !== 'number') return false;
  if (!Array.isArray(btn.opens) || !btn.opens.every((x) => typeof x === 'string')) return false;
  return true;
}

