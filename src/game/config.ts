import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MainScene } from './scenes/MainScene';
import { GAME_WIDTH, GAME_HEIGHT, BG_COLOR } from './constants';

export function createGameConfig(): Phaser.Types.Core.GameConfig {
  return {
    type: Phaser.AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: BG_COLOR,
    scene: [BootScene, MainScene],
    render: {
      pixelArt: true,
      antialias: false,
      roundPixels: true,
    },
    scale: {
      mode: Phaser.Scale.NONE, // Don't scale - maintain exact pixel size
      autoCenter: Phaser.Scale.CENTER_BOTH,
      resizeInterval: 0, // Disable resize animation
    },
  };
}
