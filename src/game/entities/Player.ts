import Phaser from 'phaser';
import {
  TILE_SIZE,
  PLAYER_COLOR,
  PLAYER_SIZE,
  PLAYER_RADIUS,
  MOVE_DURATION,
} from '../constants';
import { AssetKeys, isAssetLoaded } from '@/assets';
import type { Direction } from '@levels/types';

export class Player extends Phaser.GameObjects.Container {
  private gridX: number;
  private gridY: number;
  private facing: Direction = 'right';
  private isMoving = false;
  private sprite: Phaser.GameObjects.Sprite | null = null;
  private fallbackGraphics: Phaser.GameObjects.Graphics | null = null;
  private useSprite: boolean;

  constructor(scene: Phaser.Scene, gridX: number, gridY: number) {
    const pixelX = gridX * TILE_SIZE + TILE_SIZE / 2;
    const pixelY = gridY * TILE_SIZE + TILE_SIZE / 2;
    super(scene, pixelX, pixelY);

    this.gridX = gridX;
    this.gridY = gridY;

    this.useSprite = isAssetLoaded(AssetKeys.PLAYER) || scene.textures.exists(AssetKeys.PLAYER);

    if (this.useSprite) {
      this.createSprite();
    } else {
      this.createFallbackGraphics();
    }

    scene.add.existing(this);
  }

  private createSprite(): void {
    this.sprite = this.scene.add.sprite(0, 0, AssetKeys.PLAYER);
    this.sprite.setScale(PLAYER_SIZE / 32);
    this.add(this.sprite);

    if (this.scene.anims.exists(AssetKeys.PLAYER_IDLE)) {
      this.sprite.play(AssetKeys.PLAYER_IDLE);
    }
  }

  private createFallbackGraphics(): void {
    this.fallbackGraphics = this.scene.add.graphics();
    this.fallbackGraphics.fillStyle(PLAYER_COLOR, 1);
    this.fallbackGraphics.fillRoundedRect(
      -PLAYER_SIZE / 2,
      -PLAYER_SIZE / 2,
      PLAYER_SIZE,
      PLAYER_SIZE,
      PLAYER_RADIUS
    );
    this.fallbackGraphics.fillStyle(0x0a0a12, 1);
    this.fallbackGraphics.fillCircle(6, -4, 5);
    this.fallbackGraphics.fillStyle(0xffffff, 1);
    this.fallbackGraphics.fillCircle(7, -5, 2);
    this.add(this.fallbackGraphics);
  }

  getGridPosition(): { x: number; y: number } {
    return { x: this.gridX, y: this.gridY };
  }

  getIsMoving(): boolean {
    return this.isMoving;
  }

  async moveTo(
    targetX: number,
    targetY: number,
    direction: Direction
  ): Promise<void> {
    if (this.isMoving) return;

    this.isMoving = true;
    this.rotateToDirection(direction);

    // Play walk animation
    if (this.sprite && this.scene.anims.exists(AssetKeys.PLAYER_WALK)) {
      this.sprite.play(AssetKeys.PLAYER_WALK);
    }

    const targetPixelX = targetX * TILE_SIZE + TILE_SIZE / 2;
    const targetPixelY = targetY * TILE_SIZE + TILE_SIZE / 2;

    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: this,
        x: targetPixelX,
        y: targetPixelY,
        duration: MOVE_DURATION,
        ease: 'Quad.easeInOut',
        onComplete: () => {
          this.gridX = targetX;
          this.gridY = targetY;
          this.isMoving = false;

          if (this.sprite && this.scene.anims.exists(AssetKeys.PLAYER_IDLE)) {
            this.sprite.play(AssetKeys.PLAYER_IDLE);
          }

          resolve();
        },
      });
    });
  }

  async rotateToDirection(direction: Direction): Promise<void> {
    this.facing = direction;
    const angles: Record<Direction, number> = {
      right: 0,
      down: 90,
      left: 180,
      up: -90,
    };

    if (this.sprite) {
      this.sprite.setFlipX(direction === 'left');
      if (direction === 'up' || direction === 'down') {
        this.sprite.setAngle(angles[direction]);
      } else {
        this.sprite.setAngle(0);
      }
      await this.waitFrame();
    } else if (this.fallbackGraphics) {
      return new Promise((resolve) => {
        this.scene.tweens.add({
          targets: this.fallbackGraphics,
          angle: angles[direction],
          duration: MOVE_DURATION / 2,
          ease: 'Quad.easeOut',
          onComplete: () => resolve(),
        });
      });
    } else {
      await this.waitFrame();
    }
  }

  getFacing(): Direction {
    return this.facing;
  }

  private waitFrame(): Promise<void> {
    return new Promise((resolve) => {
      this.scene.time.delayedCall(16, resolve);
    });
  }

  resetPosition(gridX: number, gridY: number): void {
    this.gridX = gridX;
    this.gridY = gridY;
    this.facing = 'right';
    this.x = gridX * TILE_SIZE + TILE_SIZE / 2;
    this.y = gridY * TILE_SIZE + TILE_SIZE / 2;
    this.isMoving = false;

    if (this.sprite) {
      this.sprite.setAngle(0);
      this.sprite.setFlipX(false);
      if (this.scene.anims.exists(AssetKeys.PLAYER_IDLE)) {
        this.sprite.play(AssetKeys.PLAYER_IDLE);
      }
    } else if (this.fallbackGraphics) {
      this.fallbackGraphics.setAngle(0);
    }
  }

  playErrorAnimation(): void {
    // Shake animation
    this.scene.tweens.add({
      targets: this,
      x: this.x - 4,
      yoyo: true,
      repeat: 3,
      duration: 50,
      ease: 'Sine.easeInOut',
    });

    // Flash red
    if (this.sprite) {
      this.sprite.setTint(0xf87171);
      this.scene.time.delayedCall(300, () => {
        this.sprite?.clearTint();
      });
    } else if (this.fallbackGraphics) {
      this.fallbackGraphics.clear();
      this.fallbackGraphics.fillStyle(0xf87171, 1);
      this.fallbackGraphics.fillRoundedRect(
        -PLAYER_SIZE / 2,
        -PLAYER_SIZE / 2,
        PLAYER_SIZE,
        PLAYER_SIZE,
        PLAYER_RADIUS
      );
      this.scene.time.delayedCall(300, () => {
        this.fallbackGraphics?.clear();
        this.fallbackGraphics?.fillStyle(PLAYER_COLOR, 1);
        this.fallbackGraphics?.fillRoundedRect(
          -PLAYER_SIZE / 2,
          -PLAYER_SIZE / 2,
          PLAYER_SIZE,
          PLAYER_SIZE,
          PLAYER_RADIUS
        );
        this.fallbackGraphics?.fillStyle(0x0a0a12, 1);
        this.fallbackGraphics?.fillCircle(6, -4, 5);
        this.fallbackGraphics?.fillStyle(0xffffff, 1);
        this.fallbackGraphics?.fillCircle(7, -5, 2);
      });
    }
  }

  playSuccessAnimation(): void {
    // Pulse animation
    this.scene.tweens.add({
      targets: this,
      scaleX: 1.2,
      scaleY: 1.2,
      yoyo: true,
      duration: 200,
      ease: 'Quad.easeOut',
    });

    // Flash green
    if (this.sprite) {
      this.sprite.setTint(0x4ade80);
    } else if (this.fallbackGraphics) {
      this.fallbackGraphics.clear();
      this.fallbackGraphics.fillStyle(0x4ade80, 1);
      this.fallbackGraphics.fillRoundedRect(
        -PLAYER_SIZE / 2,
        -PLAYER_SIZE / 2,
        PLAYER_SIZE,
        PLAYER_SIZE,
        PLAYER_RADIUS
      );
    }
  }
}
