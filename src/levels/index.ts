// Schema and types
export * from './schema';
export type { LevelDefinition, LevelState, Collectible, GridPosition } from './schema';

// Loader functions
export {
  loadAllLevels,
  getLevelByNumber,
  getLevelById,
  getNextLevel,
  getLevelCount,
  createLevelState,
  checkLevelComplete,
} from './loader';

// Re-export types from old format for compatibility
export type { Direction, MoveCommand, ExecutionResult } from './types';
