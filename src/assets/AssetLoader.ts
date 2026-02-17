import Phaser from 'phaser';
import { AssetKeys } from './AssetKeys';
import { TILE_SIZE } from '@game/constants';

const ASSET_MANIFEST: Record<string, { path: string; type: 'image' | 'spritesheet'; frameConfig?: Phaser.Types.Loader.FileTypes.ImageFrameConfig }> = {
  [AssetKeys.PLAYER]: {
    path: '/src/assets/generated/player.png',
    type: 'spritesheet',
    frameConfig: { frameWidth: 32, frameHeight: 32 },
  },
  [AssetKeys.TILESET]: {
    path: '/src/assets/generated/tileset.png',
    type: 'image',
  },
  [AssetKeys.COLLECTIBLE_BOOK]: {
    path: '/src/assets/generated/book.png',
    type: 'image',
  },
  [AssetKeys.COLLECTIBLE_TERMINAL]: {
    path: '/src/assets/generated/terminal.png',
    type: 'image',
  },
  [AssetKeys.BUTTON_UP]: {
    path: '/src/assets/generated/button-up.png',
    type: 'image',
  },
  [AssetKeys.BUTTON_DOWN]: {
    path: '/src/assets/generated/button-down.png',
    type: 'image',
  },
  [AssetKeys.DOOR_CLOSED]: {
    path: '/src/assets/generated/door-closed.png',
    type: 'image',
  },
  [AssetKeys.DOOR_OPEN]: {
    path: '/src/assets/generated/door-open.png',
    type: 'image',
  },
};

const loadedAssets = new Set<string>();

export function isAssetLoaded(key: string): boolean {
  return loadedAssets.has(key);
}

export function preloadAssets(scene: Phaser.Scene): void {
  scene.load.on('loaderror', (file: Phaser.Loader.File) => {
    console.warn(`Asset failed to load: ${file.key} (${file.url})`);
  });

  scene.load.on('filecomplete', (key: string) => {
    loadedAssets.add(key);
  });

  for (const [key, config] of Object.entries(ASSET_MANIFEST)) {
    try {
      if (config.type === 'spritesheet' && config.frameConfig) {
        scene.load.spritesheet(key, config.path, config.frameConfig);
      } else {
        scene.load.image(key, config.path);
      }
    } catch (e) {
      console.warn(`Failed to queue asset: ${key}`);
    }
  }
}

export function createAnimations(scene: Phaser.Scene): void {
  if (!isAssetLoaded(AssetKeys.PLAYER)) return;

  if (!scene.anims.exists(AssetKeys.PLAYER_IDLE)) {
    scene.anims.create({
      key: AssetKeys.PLAYER_IDLE,
      frames: scene.anims.generateFrameNumbers(AssetKeys.PLAYER, { start: 0, end: 1 }),
      frameRate: 2,
      repeat: -1,
    });
  }

  if (!scene.anims.exists(AssetKeys.PLAYER_WALK)) {
    scene.anims.create({
      key: AssetKeys.PLAYER_WALK,
      frames: scene.anims.generateFrameNumbers(AssetKeys.PLAYER, { start: 2, end: 5 }),
      frameRate: 8,
      repeat: -1,
    });
  }
}

export function generateFallbackTextures(scene: Phaser.Scene): void {
  const size = TILE_SIZE;
  const smallSize = 28;

  if (!isAssetLoaded(AssetKeys.PLAYER)) {
    const playerGraphics = scene.make.graphics({ x: 0, y: 0 });
    playerGraphics.fillStyle(0x00d4ff, 1);
    playerGraphics.fillRoundedRect(0, 0, 32, 32, 6);
    playerGraphics.fillStyle(0x0a0a12, 1);
    playerGraphics.fillCircle(20, 10, 5);
    playerGraphics.fillStyle(0xffffff, 1);
    playerGraphics.fillCircle(21, 9, 2);
    playerGraphics.generateTexture(AssetKeys.PLAYER, 32, 32);
    playerGraphics.destroy();
  }

  // Book fallback (purple)
  if (!isAssetLoaded(AssetKeys.COLLECTIBLE_BOOK)) {
    const bookGraphics = scene.make.graphics({ x: 0, y: 0 });
    bookGraphics.fillStyle(0xa78bfa, 1);
    bookGraphics.fillRoundedRect(2, 4, smallSize - 4, smallSize - 8, 3);
    bookGraphics.fillStyle(0x12121c, 1);
    bookGraphics.fillRect(6, 8, smallSize - 12, 2);
    bookGraphics.fillRect(6, 13, smallSize - 12, 2);
    bookGraphics.generateTexture(AssetKeys.COLLECTIBLE_BOOK, smallSize, smallSize);
    bookGraphics.destroy();
  }

  if (!isAssetLoaded(AssetKeys.COLLECTIBLE_TERMINAL)) {
    const termGraphics = scene.make.graphics({ x: 0, y: 0 });
    termGraphics.fillStyle(0x22d3ee, 1);
    termGraphics.fillRoundedRect(2, 2, smallSize - 4, smallSize - 8, 4);
    termGraphics.fillStyle(0x12121c, 1);
    termGraphics.fillRoundedRect(5, 5, smallSize - 10, smallSize - 14, 2);
    termGraphics.fillStyle(0x4ade80, 1);
    termGraphics.fillRect(8, 8, 4, 2);
    termGraphics.generateTexture(AssetKeys.COLLECTIBLE_TERMINAL, smallSize, smallSize);
    termGraphics.destroy();
  }

  if (!isAssetLoaded(AssetKeys.BUTTON_UP)) {
    const btnUpGraphics = scene.make.graphics({ x: 0, y: 0 });
    btnUpGraphics.fillStyle(0x6b7280, 1);
    btnUpGraphics.fillRoundedRect(4, 8, size - 8, size - 12, 4);
    btnUpGraphics.fillStyle(0x9ca3af, 1);
    btnUpGraphics.fillRoundedRect(6, 10, size - 12, size - 18, 3);
    btnUpGraphics.generateTexture(AssetKeys.BUTTON_UP, size, size);
    btnUpGraphics.destroy();
  }

  if (!isAssetLoaded(AssetKeys.BUTTON_DOWN)) {
    const btnDownGraphics = scene.make.graphics({ x: 0, y: 0 });
    btnDownGraphics.fillStyle(0x4b5563, 1);
    btnDownGraphics.fillRoundedRect(4, 12, size - 8, size - 16, 4);
    btnDownGraphics.fillStyle(0x4ade80, 1);
    btnDownGraphics.fillRoundedRect(6, 14, size - 12, size - 20, 3);
    btnDownGraphics.generateTexture(AssetKeys.BUTTON_DOWN, size, size);
    btnDownGraphics.destroy();
  }

  // Door closed fallback (red-ish)
  if (!isAssetLoaded(AssetKeys.DOOR_CLOSED)) {
    const doorClosedGraphics = scene.make.graphics({ x: 0, y: 0 });
    doorClosedGraphics.fillStyle(0xdc2626, 0.8);
    doorClosedGraphics.fillRoundedRect(2, 2, size - 4, size - 4, 4);
    doorClosedGraphics.lineStyle(3, 0xfca5a5, 1);
    doorClosedGraphics.strokeRoundedRect(2, 2, size - 4, size - 4, 4);
    doorClosedGraphics.lineStyle(3, 0xfca5a5, 1);
    doorClosedGraphics.moveTo(12, 12);
    doorClosedGraphics.lineTo(size - 12, size - 12);
    doorClosedGraphics.moveTo(size - 12, 12);
    doorClosedGraphics.lineTo(12, size - 12);
    doorClosedGraphics.strokePath();
    doorClosedGraphics.generateTexture(AssetKeys.DOOR_CLOSED, size, size);
    doorClosedGraphics.destroy();
  }

  if (!isAssetLoaded(AssetKeys.DOOR_OPEN)) {
    const doorOpenGraphics = scene.make.graphics({ x: 0, y: 0 });
    doorOpenGraphics.fillStyle(0x22c55e, 0.3);
    doorOpenGraphics.fillRoundedRect(2, 2, size - 4, size - 4, 4);
    doorOpenGraphics.lineStyle(2, 0x22c55e, 0.5);
    doorOpenGraphics.strokeRoundedRect(2, 2, size - 4, size - 4, 4);
    doorOpenGraphics.generateTexture(AssetKeys.DOOR_OPEN, size, size);
    doorOpenGraphics.destroy();
  }
}

