import Phaser from 'phaser';
import { TILE_SIZE, COLLECTIBLE_SIZE, COLLECTIBLE_COLORS } from '../constants';
import { AssetKeys, isAssetLoaded } from '@/assets';
import type { CollectibleType } from '@levels/schema';

const COLLECTIBLE_ASSET_MAP: Record<CollectibleType, string> = {
  book: AssetKeys.COLLECTIBLE_BOOK,
  terminal: AssetKeys.COLLECTIBLE_TERMINAL,
};

export class CollectibleEntity extends Phaser.GameObjects.Container {
  readonly collectibleId: string;
  readonly collectibleType: CollectibleType;
  readonly gridX: number;
  readonly gridY: number;
  private isCollected = false;
  private sprite: Phaser.GameObjects.Sprite | null = null;
  private fallbackGraphics: Phaser.GameObjects.Graphics | null = null;
  private glow: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    id: string,
    type: CollectibleType,
    gridX: number,
    gridY: number
  ) {
    const pixelX = gridX * TILE_SIZE + TILE_SIZE / 2;
    const pixelY = gridY * TILE_SIZE + TILE_SIZE / 2;
    super(scene, pixelX, pixelY);

    this.collectibleId = id;
    this.collectibleType = type;
    this.gridX = gridX;
    this.gridY = gridY;

    const color = COLLECTIBLE_COLORS[type];
    const assetKey = COLLECTIBLE_ASSET_MAP[type];

    this.glow = scene.add.graphics();
    this.glow.fillStyle(color, 0.2);
    this.glow.fillCircle(0, 0, COLLECTIBLE_SIZE / 2 + 6);
    this.add(this.glow);

    const useSprite = isAssetLoaded(assetKey) || scene.textures.exists(assetKey);

    if (useSprite) {
      this.sprite = scene.add.sprite(0, 0, assetKey);
      this.add(this.sprite);
    } else {
      this.createFallbackGraphics(type, color);
    }

    scene.tweens.add({
      targets: this,
      y: pixelY - 3,
      duration: 1000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    scene.tweens.add({
      targets: this.glow,
      alpha: 0.5,
      duration: 800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    scene.add.existing(this);
  }

  private createFallbackGraphics(type: CollectibleType, color: number): void {
    this.fallbackGraphics = this.scene.add.graphics();
    const size = COLLECTIBLE_SIZE;
    const half = size / 2;

    this.fallbackGraphics.fillStyle(color, 1);

    switch (type) {
      case 'book':
        this.fallbackGraphics.fillRoundedRect(-half, -half * 0.8, size, size * 0.8, 3);
        this.fallbackGraphics.fillStyle(0x12121c, 1);
        this.fallbackGraphics.fillRect(-half + 4, -half * 0.8 + 4, size - 8, 2);
        this.fallbackGraphics.fillRect(-half + 4, -half * 0.8 + 10, size - 8, 2);
        break;

      case 'terminal':
        this.fallbackGraphics.fillRoundedRect(-half, -half, size, size * 0.75, 4);
        this.fallbackGraphics.fillStyle(0x12121c, 1);
        this.fallbackGraphics.fillRoundedRect(-half + 3, -half + 3, size - 6, size * 0.75 - 6, 2);
        this.fallbackGraphics.fillStyle(0x4ade80, 1);
        this.fallbackGraphics.fillRect(-half + 6, -half + 6, 4, 2);
        this.fallbackGraphics.fillStyle(color, 1);
        this.fallbackGraphics.fillRect(-3, half * 0.5, 6, 4);
        break;
    }

    this.add(this.fallbackGraphics);
  }

  collect(): void {
    if (this.isCollected) return;
    this.isCollected = true;

    this.scene.tweens.add({
      targets: this,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0,
      y: this.y - 20,
      duration: 300,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.destroy();
      },
    });
  }

  getIsCollected(): boolean {
    return this.isCollected;
  }
}
