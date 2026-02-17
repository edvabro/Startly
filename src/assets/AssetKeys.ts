export const AssetKeys = {
  PLAYER: 'player',
  PLAYER_IDLE: 'player-idle',
  PLAYER_WALK: 'player-walk',
  TILESET: 'tileset',
  TILE_FLOOR: 'tile-floor',
  TILE_WALL: 'tile-wall',
  TILE_EXIT: 'tile-exit',
  COLLECTIBLE_BOOK: 'collectible-book',
  COLLECTIBLE_TERMINAL: 'collectible-terminal',
  BUTTON_UP: 'button-up',
  BUTTON_DOWN: 'button-down',
  DOOR_CLOSED: 'door-closed',
  DOOR_OPEN: 'door-open',
  UI_ICONS: 'ui-icons',
} as const;

export type AssetKey = (typeof AssetKeys)[keyof typeof AssetKeys];

