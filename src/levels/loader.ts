import type { LevelDefinition, LevelState } from './schema';
import { validateLevelDefinition } from './schema';

// Import all level JSON files
import level01 from './level01.json';
import level02 from './level02.json';
import level03 from './level03.json';
import level04 from './level04.json';
import level05 from './level05.json';
import level06 from './level06.json';
import level07 from './level07.json';
import level08 from './level08.json';
import level09 from './level09.json';
import level10 from './level10.json';
import level11 from './level11.json';
import level12 from './level12.json';
import level13 from './level13.json';
import level14 from './level14.json';
import level15 from './level15.json';

/** All available levels */
const LEVEL_DATA: unknown[] = [
  level01,
  level02,
  level03,
  level04,
  level05,
  level06,
  level07,
  level08,
  level09,
  level10,
  level11,
  level12,
  level13,
  level14,
  level15,
];

/** Validated and cached levels */
let cachedLevels: LevelDefinition[] | null = null;

/**
 * Load and validate all levels
 */
export function loadAllLevels(): LevelDefinition[] {
  if (cachedLevels !== null) {
    return cachedLevels;
  }

  const levels: LevelDefinition[] = [];

  for (const data of LEVEL_DATA) {
    if (validateLevelDefinition(data)) {
      levels.push(data);
    } else {
      console.error('Invalid level definition:', data);
    }
  }

  // Sort by level number
  levels.sort((a, b) => a.number - b.number);
  cachedLevels = levels;

  return levels;
}

/**
 * Get a level by its number
 */
export function getLevelByNumber(num: number): LevelDefinition | undefined {
  const levels = loadAllLevels();
  return levels.find((level) => level.number === num);
}

/**
 * Get a level by its ID
 */
export function getLevelById(id: string): LevelDefinition | undefined {
  const levels = loadAllLevels();
  return levels.find((level) => level.id === id);
}

/**
 * Get the next level after the given one
 */
export function getNextLevel(currentNumber: number): LevelDefinition | undefined {
  const levels = loadAllLevels();
  return levels.find((level) => level.number > currentNumber);
}

/**
 * Get total number of levels
 */
export function getLevelCount(): number {
  return loadAllLevels().length;
}

/**
 * Create initial level state from a definition
 */
export function createLevelState(definition: LevelDefinition): LevelState {
  const openDoors = new Set<string>();
  const pressedButtons = new Set<string>();

  // Doors start closed unless startsOpen is true
  if (definition.doors) {
    for (const door of definition.doors) {
      if (door.startsOpen === true) {
        openDoors.add(door.id);
      }
    }
  }

  return {
    definition,
    collectedItems: new Set(),
    stepsTaken: 0,
    isComplete: false,
    openDoors,
    pressedButtons,
  };
}

/**
 * Check if level completion requirements are met
 */
export function checkLevelComplete(state: LevelState, atExit: boolean): {
  complete: boolean;
  reason?: string;
} {
  const { definition, collectedItems, stepsTaken } = state;
  const { constraints, collectibles } = definition;

  // Must be at exit
  if (!atExit) {
    return { complete: false, reason: 'Not at exit' };
  }

  // Check max steps constraint
  if (constraints?.maxSteps !== undefined && stepsTaken > constraints.maxSteps) {
    return {
      complete: false,
      reason: `Took ${stepsTaken} steps (max: ${constraints.maxSteps})`,
    };
  }

  // Check collectAll constraint
  if (constraints?.collectAll === true && collectibles !== undefined) {
    const allCollected = collectibles.every((c) => collectedItems.has(c.id));
    if (!allCollected) {
      const remaining = collectibles.filter((c) => !collectedItems.has(c.id)).length;
      return {
        complete: false,
        reason: `${remaining} collectible(s) remaining`,
      };
    }
  }

  // Check required collectibles
  if (constraints?.requiredCollectibles !== undefined) {
    const missing = constraints.requiredCollectibles.filter(
      (id) => !collectedItems.has(id)
    );
    if (missing.length > 0) {
      return {
        complete: false,
        reason: `Missing required items: ${missing.join(', ')}`,
      };
    }
  }

  return { complete: true };
}
