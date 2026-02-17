import Phaser from 'phaser';
import {
  preloadAssets,
  createAnimations,
  generateFallbackTextures,
} from '@/assets';

/**
 * Boot scene - handles asset loading before main game
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  preload(): void {
    // Show loading progress
    const { width, height } = this.scale;

    const progressBar = this.add.graphics();
    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x2a2a3a, 0.8);
    progressBox.fillRoundedRect(width / 2 - 160, height / 2 - 15, 320, 30, 8);

    const loadingText = this.add.text(width / 2, height / 2 - 40, 'Loading...', {
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: '16px',
      color: '#6ee7b7',
    });
    loadingText.setOrigin(0.5);

    this.load.on('progress', (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0x00d4ff, 1);
      progressBar.fillRoundedRect(width / 2 - 155, height / 2 - 10, 310 * value, 20, 6);
    });

    this.load.on('complete', () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    // Load all game assets
    preloadAssets(this);
  }

  create(): void {
    // Generate fallback textures for any missing assets
    generateFallbackTextures(this);

    // Create animations
    createAnimations(this);

    // Start main game scene
    this.scene.start('MainScene');
  }
}

