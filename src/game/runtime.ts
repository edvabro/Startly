import type { Direction } from '@levels/types';
import type { LevelDefinition, Collectible } from '@levels/schema';

export interface RuntimeContext {
  playerX: number;
  playerY: number;
  facing: Direction;
  level: LevelDefinition;
  collected: Set<string>;
  openDoors: Set<string>;
  pressedButtons: Set<string>;
  getTileAt(x: number, y: number): TileInfo;
  getPlayerTile(): TileInfo;
  getFrontTile(): TileInfo;
}

export interface TileInfo {
  x: number;
  y: number;
  isWall: boolean;
  isExit: boolean;
  collectible: Collectible | null;
  isOutOfBounds: boolean;
}

export type ConditionType =
  | 'frontIsClear'
  | 'frontIsBlocked'
  | 'onBook'
  | 'onTerminal'
  | 'onExit'
  | 'onCollectible'
  | 'facingUp'
  | 'facingDown'
  | 'facingLeft'
  | 'facingRight';

export function evaluateCondition(
  condition: ConditionType,
  context: RuntimeContext
): boolean {
  switch (condition) {
    // Movement conditions
    case 'frontIsClear': {
      const front = context.getFrontTile();
      return !front.isWall && !front.isOutOfBounds;
    }
    case 'frontIsBlocked': {
      const front = context.getFrontTile();
      return front.isWall || front.isOutOfBounds;
    }

    // Position conditions
    case 'onBook': {
      const tile = context.getPlayerTile();
      return tile.collectible?.type === 'book' && !context.collected.has(tile.collectible.id);
    }
    case 'onTerminal': {
      const tile = context.getPlayerTile();
      return tile.collectible?.type === 'terminal' && !context.collected.has(tile.collectible.id);
    }
    case 'onCollectible': {
      const tile = context.getPlayerTile();
      return tile.collectible !== null && !context.collected.has(tile.collectible.id);
    }
    case 'onExit': {
      const tile = context.getPlayerTile();
      return tile.isExit;
    }

    // Facing conditions
    case 'facingUp':
      return context.facing === 'up';
    case 'facingDown':
      return context.facing === 'down';
    case 'facingLeft':
      return context.facing === 'left';
    case 'facingRight':
      return context.facing === 'right';

    default:
      return false;
  }
}

export function createRuntimeContext(
  level: LevelDefinition,
  playerX: number,
  playerY: number,
  facing: Direction,
  collected: Set<string>,
  openDoors: Set<string>,
  pressedButtons: Set<string>
): RuntimeContext {
  const context: RuntimeContext = {
    playerX,
    playerY,
    facing,
    level,
    collected,
    openDoors,
    pressedButtons,

    getTileAt(x: number, y: number): TileInfo {
      const { grid, walls, exit, collectibles, doors } = level;
      const { width, height } = grid;

      const isOutOfBounds = x < 0 || x >= width || y < 0 || y >= height;
      const isWallFromList = walls.some((w) => w.x === x && w.y === y);
      const doorAt = doors?.find((d) => d.x === x && d.y === y) ?? null;
      const isClosedDoor = doorAt !== null && !this.openDoors.has(doorAt.id);

      const isWall = isOutOfBounds || isWallFromList || isClosedDoor;
      const isExit = x === exit.x && y === exit.y;
      const collectible = collectibles?.find((c) => c.x === x && c.y === y) ?? null;

      return { x, y, isWall, isExit, collectible, isOutOfBounds };
    },

    getPlayerTile(): TileInfo {
      return this.getTileAt(this.playerX, this.playerY);
    },

    getFrontTile(): TileInfo {
      const deltas: Record<Direction, { dx: number; dy: number }> = {
        up: { dx: 0, dy: -1 },
        down: { dx: 0, dy: 1 },
        left: { dx: -1, dy: 0 },
        right: { dx: 1, dy: 0 },
      };
      const delta = deltas[this.facing];
      return this.getTileAt(this.playerX + delta.dx, this.playerY + delta.dy);
    },
  };

  return context;
}


