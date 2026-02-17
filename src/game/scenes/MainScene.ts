import Phaser from 'phaser';
import {
  TILE_SIZE,
  GRID_COLOR,
  GRID_ALPHA,
  WALL_COLOR,
  FLOOR_COLOR,
  EXIT_COLOR,
  IS_DEV,
} from '../constants';
import { Player } from '../entities/Player';
import { CollectibleEntity } from '../entities/Collectible';
import { gameEvents } from '../events';
import { parseAndExecute, formatErrors } from '../parser';
import { createRuntimeContext } from '../runtime';
import {
  type LevelDefinition,
  type LevelState,
  type Direction,
  type ExecutionResult,
  getLevelByNumber,
  createLevelState,
  checkLevelComplete,
} from '@levels';

export class MainScene extends Phaser.Scene {
  private player: Player | null = null;
  private collectibles: CollectibleEntity[] = [];
  private levelState: LevelState | null = null;
  private fpsText: Phaser.GameObjects.Text | null = null;
  private isExecuting = false;

  private floorGraphics: Phaser.GameObjects.Graphics | null = null;
  private gridGraphics: Phaser.GameObjects.Graphics | null = null;
  private wallGraphics: Phaser.GameObjects.Graphics | null = null;
  private exitGraphics: Phaser.GameObjects.Graphics | null = null;
  private doorGraphics: Phaser.GameObjects.Graphics | null = null;
  private buttonGraphics: Phaser.GameObjects.Graphics | null = null;
  private debugBg: Phaser.GameObjects.Rectangle | null = null;
  private currentLevelNumber = 0;

  constructor() {
    super({ key: 'MainScene' });
  }

  create(): void {
    this.floorGraphics = this.add.graphics().setDepth(0);
    this.gridGraphics = this.add.graphics().setDepth(1);
    this.wallGraphics = this.add.graphics().setDepth(2);
    this.exitGraphics = this.add.graphics().setDepth(3);
    this.buttonGraphics = this.add.graphics().setDepth(4);
    this.doorGraphics = this.add.graphics().setDepth(5);

    this.loadLevel(1);

    if (IS_DEV) {
      this.createDebugOverlay();
    }

    (window as unknown as { executeCode: (code: string) => Promise<ExecutionResult> }).executeCode =
      this.executeCode.bind(this);
    (window as unknown as { resetPlayer: () => void }).resetPlayer =
      this.resetPlayer.bind(this);
    (window as unknown as { loadLevel: (num: number) => void }).loadLevel =
      this.loadLevel.bind(this);
  }

  override update(): void {
    if (IS_DEV && this.fpsText !== null) {
      const fps = Math.round(this.game.loop.actualFps);
      this.fpsText.setText(`FPS: ${fps}`);
    }
  }

  loadLevel(levelNumber: number): void {
    if (levelNumber === this.currentLevelNumber && this.levelState) {
      this.resetPlayer();
      return;
    }

    const definition = getLevelByNumber(levelNumber);
    if (!definition) {
      console.error(`Level ${levelNumber} not found`);
      return;
    }

    const newWidth = definition.grid.width * TILE_SIZE;
    const newHeight = definition.grid.height * TILE_SIZE;
    this.scale.setGameSize(newWidth, newHeight);

    this.currentLevelNumber = levelNumber;
    this.clearLevel();
    this.levelState = createLevelState(definition);
    this.drawLevel(definition);
    this.createCollectibles(definition);
    this.createPlayer(definition);
    gameEvents.emit('level:loaded', { level: definition });
  }

  private clearLevel(): void {
    this.floorGraphics?.clear();
    this.gridGraphics?.clear();
    this.wallGraphics?.clear();
    this.exitGraphics?.clear();
    this.doorGraphics?.clear();
    this.buttonGraphics?.clear();

    if (this.player) {
      this.player.destroy();
      this.player = null;
    }

    for (const collectible of this.collectibles) {
      collectible.destroy();
    }
    this.collectibles = [];
  }

  private drawLevel(definition: LevelDefinition): void {
    const { grid, walls, exit } = definition;
    const { width, height } = grid;

    this.floorGraphics!.fillStyle(FLOOR_COLOR, 1);
    this.floorGraphics!.fillRect(0, 0, width * TILE_SIZE, height * TILE_SIZE);

    this.gridGraphics!.lineStyle(1, GRID_COLOR, GRID_ALPHA);
    for (let x = 0; x <= width; x++) {
      this.gridGraphics!.moveTo(x * TILE_SIZE, 0);
      this.gridGraphics!.lineTo(x * TILE_SIZE, height * TILE_SIZE);
    }
    for (let y = 0; y <= height; y++) {
      this.gridGraphics!.moveTo(0, y * TILE_SIZE);
      this.gridGraphics!.lineTo(width * TILE_SIZE, y * TILE_SIZE);
    }
    this.gridGraphics!.strokePath();

    this.wallGraphics!.fillStyle(WALL_COLOR, 1);
    for (const wall of walls) {
      const px = wall.x * TILE_SIZE;
      const py = wall.y * TILE_SIZE;
      this.wallGraphics!.fillRoundedRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4, 4);
    }

    const exitPx = exit.x * TILE_SIZE;
    const exitPy = exit.y * TILE_SIZE;
    this.exitGraphics!.fillStyle(EXIT_COLOR, 0.25);
    this.exitGraphics!.fillRoundedRect(exitPx + 4, exitPy + 4, TILE_SIZE - 8, TILE_SIZE - 8, 8);
    this.exitGraphics!.lineStyle(2, EXIT_COLOR, 0.8);
    this.exitGraphics!.strokeRoundedRect(exitPx + 4, exitPy + 4, TILE_SIZE - 8, TILE_SIZE - 8, 8);

    this.redrawDoorsAndButtons();
  }

  private redrawDoorsAndButtons(): void {
    if (!this.levelState || !this.doorGraphics || !this.buttonGraphics) return;

    const { definition, openDoors, pressedButtons } = this.levelState;
    const doors = definition.doors ?? [];
    const buttons = definition.buttons ?? [];

    this.doorGraphics.clear();
    this.buttonGraphics.clear();

    for (const btn of buttons) {
      const px = btn.x * TILE_SIZE;
      const py = btn.y * TILE_SIZE;
      const pressed = pressedButtons.has(btn.id);

      this.buttonGraphics.fillStyle(pressed ? 0x4ade80 : 0xf472b6, 0.35);
      this.buttonGraphics.fillRoundedRect(px + 10, py + 10, TILE_SIZE - 20, TILE_SIZE - 20, 10);
      this.buttonGraphics.lineStyle(2, pressed ? 0x4ade80 : 0xf472b6, 0.9);
      this.buttonGraphics.strokeRoundedRect(px + 10, py + 10, TILE_SIZE - 20, TILE_SIZE - 20, 10);
    }

    for (const door of doors) {
      const px = door.x * TILE_SIZE;
      const py = door.y * TILE_SIZE;
      const isOpen = openDoors.has(door.id);

      if (isOpen) {
        this.doorGraphics.lineStyle(2, 0x22c55e, 0.55);
        this.doorGraphics.strokeRoundedRect(px + 6, py + 6, TILE_SIZE - 12, TILE_SIZE - 12, 8);
      } else {
        this.doorGraphics.fillStyle(0xef4444, 0.25);
        this.doorGraphics.fillRoundedRect(px + 6, py + 6, TILE_SIZE - 12, TILE_SIZE - 12, 8);
        this.doorGraphics.lineStyle(2, 0xef4444, 0.85);
        this.doorGraphics.strokeRoundedRect(px + 6, py + 6, TILE_SIZE - 12, TILE_SIZE - 12, 8);
      }
    }
  }

  private createCollectibles(definition: LevelDefinition): void {
    if (!definition.collectibles) return;

    for (const collectible of definition.collectibles) {
      const entity = new CollectibleEntity(
        this,
        collectible.id,
        collectible.type,
        collectible.x,
        collectible.y
      );
      entity.setDepth(10);
      this.collectibles.push(entity);
    }
  }

  private createPlayer(definition: LevelDefinition): void {
    const { playerStart } = definition;
    this.player = new Player(this, playerStart.x, playerStart.y);
    this.player.setDepth(20); // Above everything
  }

  private createDebugOverlay(): void {
    if (!this.debugBg) {
      this.debugBg = this.add.rectangle(8, 8, 70, 24, 0x000000, 0.6);
      this.debugBg.setOrigin(0, 0);
      this.debugBg.setDepth(1000);
    }

    if (!this.fpsText) {
      this.fpsText = this.add.text(12, 12, 'FPS: --', {
        fontFamily: 'JetBrains Mono, Fira Code, monospace',
        fontSize: '11px',
        color: '#6ee7b7',
      });
      this.fpsText.setDepth(1001);
    }
  }

  resetPlayer(): void {
    if (!this.player || !this.levelState || this.isExecuting) return;

    const { playerStart } = this.levelState.definition;
    this.player.resetPosition(playerStart.x, playerStart.y);

    this.levelState.collectedItems.clear();
    this.levelState.stepsTaken = 0;
    this.levelState.isComplete = false;
    this.levelState.openDoors = new Set(
      (this.levelState.definition.doors ?? [])
        .filter((d) => d.startsOpen === true)
        .map((d) => d.id)
    );
    this.levelState.pressedButtons.clear();

    for (const collectible of this.collectibles) {
      collectible.destroy();
    }
    this.collectibles = [];
    this.createCollectibles(this.levelState.definition);
    this.redrawDoorsAndButtons();

    gameEvents.emit('player:reset', undefined);
  }

  async executeCode(code: string): Promise<ExecutionResult> {
    if (this.isExecuting || !this.player || !this.levelState) {
      const errorResult = {
        success: false,
        reachedGoal: false,
        error: this.isExecuting
          ? 'Execution already in progress'
          : !this.player
          ? 'Player not initialized'
          : !this.levelState
          ? 'Level not loaded'
          : 'Not ready to execute',
        stepsUsed: 0,
        collectiblesGathered: [],
        finalX: 0,
        finalY: 0,
      };
      gameEvents.emit('execution:error', { message: errorResult.error, step: 0 });
      gameEvents.emit('execution:complete', errorResult);
      return errorResult;
    }

    this.resetPlayer();
    await this.waitFrame();

    const { definition } = this.levelState;
    const { playerStart } = definition;

    const runtimeContext = createRuntimeContext(
      definition,
      playerStart.x,
      playerStart.y,
      'right',
      new Set(),
      new Set(this.levelState.openDoors),
      new Set(this.levelState.pressedButtons)
    );

    const executeResult = parseAndExecute(code, runtimeContext);

    if (!executeResult.success) {
      const errorMessage = formatErrors(executeResult.errors);
      gameEvents.emit('execution:error', { message: errorMessage, step: 0 });

      return {
        success: false,
        reachedGoal: false,
        error: `Syntax Error:\n${errorMessage}`,
        stepsUsed: 0,
        collectiblesGathered: [],
        finalX: playerStart.x,
        finalY: playerStart.y,
      };
    }

    const moves = executeResult.moves;
    const turns = executeResult.turns;
    const { constraints } = definition;

    const allCommands = [
      ...turns.map((t) => ({ type: 'turn' as const, ...t })),
      ...moves.map((m) => ({ type: 'move' as const, ...m })),
    ].sort((a, b) => a.step - b.step);

    const totalSteps = allCommands.length;

    if (constraints?.maxSteps !== undefined && totalSteps > constraints.maxSteps) {
      return {
        success: false,
        reachedGoal: false,
        error: `Too many steps! Maximum allowed: ${constraints.maxSteps}, your code expands to ${totalSteps} steps.`,
        stepsUsed: totalSteps,
        collectiblesGathered: [],
        finalX: playerStart.x,
        finalY: playerStart.y,
        constraintViolation: `Max steps: ${constraints.maxSteps}`,
      };
    }

    this.isExecuting = true;
    gameEvents.emit('execution:start', { totalSteps });

    const collectedIds: string[] = [];
    let stepIndex = 0;

    for (const cmd of allCommands) {
      stepIndex++;
      gameEvents.emit('execution:step', { step: stepIndex, totalSteps });

      if (cmd.type === 'turn') {
        await this.player.rotateToDirection(cmd.direction);
        this.levelState.stepsTaken = stepIndex;
      } else {
        const { x: currentX, y: currentY } = this.player.getGridPosition();
        const facingDirection = this.player.getFacing();
        const { targetX, targetY } = this.getTargetPosition(currentX, currentY, facingDirection);

        if (this.isWall(targetX, targetY)) {
          this.player.playErrorAnimation();
          this.isExecuting = false;
          this.levelState.stepsTaken = stepIndex;

          const result: ExecutionResult = {
            success: false,
            reachedGoal: false,
            error: `Hit wall at step ${stepIndex}`,
            failedAtStep: stepIndex,
            stepsUsed: stepIndex,
            collectiblesGathered: collectedIds,
            finalX: currentX,
            finalY: currentY,
          };

          gameEvents.emit('execution:error', { message: result.error, step: stepIndex });
          gameEvents.emit('execution:complete', result);
          return result;
        }

        await this.player.moveTo(targetX, targetY, facingDirection);
        this.levelState.stepsTaken = stepIndex;

        this.handleButtonsAt(targetX, targetY);
        const collected = this.checkCollectiblePickup(targetX, targetY);
        if (collected) {
          collectedIds.push(collected);
          this.levelState.collectedItems.add(collected);
        }
      }
    }

    this.isExecuting = false;

    const { x: finalX, y: finalY } = this.player.getGridPosition();
    const atExit = finalX === definition.exit.x && finalY === definition.exit.y;

    const completion = checkLevelComplete(this.levelState, atExit);

    if (atExit && completion.complete) {
      this.player.playSuccessAnimation();
      this.levelState.isComplete = true;
    }

    const result: ExecutionResult = {
      success: true,
      reachedGoal: atExit && completion.complete,
      stepsUsed: moves.length,
      collectiblesGathered: collectedIds,
      finalX,
      finalY,
      error: atExit && !completion.complete ? completion.reason : undefined,
      constraintViolation: completion.reason,
    };

    gameEvents.emit('execution:complete', result);
    return result;
  }

  private waitFrame(): Promise<void> {
    return new Promise((resolve) => {
      this.time.delayedCall(16, resolve);
    });
  }

  private checkCollectiblePickup(x: number, y: number): string | null {
    for (const collectible of this.collectibles) {
      if (
        collectible.gridX === x &&
        collectible.gridY === y &&
        !collectible.getIsCollected()
      ) {
        collectible.collect();
        return collectible.collectibleId;
      }
    }
    return null;
  }

  private handleButtonsAt(x: number, y: number): void {
    if (!this.levelState) return;
    const buttons = this.levelState.definition.buttons ?? [];
    const btn = buttons.find((b) => b.x === x && b.y === y);
    if (!btn) return;

    if (!this.levelState.pressedButtons.has(btn.id)) {
      this.levelState.pressedButtons.add(btn.id);
      for (const doorId of btn.opens) {
        this.levelState.openDoors.add(doorId);
      }
      this.redrawDoorsAndButtons();
    }
  }

  private getTargetPosition(
    x: number,
    y: number,
    direction: Direction
  ): { targetX: number; targetY: number } {
    const deltas: Record<Direction, { dx: number; dy: number }> = {
      up: { dx: 0, dy: -1 },
      down: { dx: 0, dy: 1 },
      left: { dx: -1, dy: 0 },
      right: { dx: 1, dy: 0 },
    };

    const delta = deltas[direction];
    return {
      targetX: x + delta.dx,
      targetY: y + delta.dy,
    };
  }

  private isWall(x: number, y: number): boolean {
    if (!this.levelState) return true;

    const { grid, walls, doors } = this.levelState.definition;
    const { width, height } = grid;

    if (x < 0 || x >= width || y < 0 || y >= height) {
      return true;
    }

    if (walls.some((wall) => wall.x === x && wall.y === y)) {
      return true;
    }

    const doorAt = doors?.find((d) => d.x === x && d.y === y) ?? null;
    if (doorAt !== null && !this.levelState.openDoors.has(doorAt.id)) {
      return true;
    }

    return false;
  }
}
