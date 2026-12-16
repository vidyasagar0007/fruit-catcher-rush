/**
 * Fruit Catcher Rush - Global Game Configuration
 * Balance, item catalog and legacy save keys.
 */

export const CONFIG = {
  CANVAS: {
    DEFAULT_WIDTH: 480,
    DEFAULT_HEIGHT: 800,
    ASPECT_RATIO: 480 / 800,
  },

  PLAYER: {
    WIDTH: 122,
    HEIGHT: 60,
    BOTTOM_OFFSET: 22,
    ACCELERATION: 6800,
    FRICTION: 0.72,
    MAX_SPEED: 1050,
    TOUCH_SMOOTHING: 0.35,
  },

  FRUITS: [
    {
      type: 'apple',
      name: 'Apple',
      points: 1,
      radius: 20,
      color: '#ff3b30',
      weight: 20,
      minSpeed: 180,
      maxSpeed: 270,
    },
    {
      type: 'orange',
      name: 'Orange',
      points: 2,
      radius: 22,
      color: '#ff9500',
      weight: 18,
      minSpeed: 200,
      maxSpeed: 290,
    },
    {
      type: 'banana',
      name: 'Banana',
      points: 2,
      radius: 20,
      color: '#ffcc00',
      weight: 18,
      minSpeed: 190,
      maxSpeed: 280,
      sway: true,
    },
    {
      type: 'watermelon',
      name: 'Watermelon',
      points: 3,
      radius: 24,
      color: '#2ecc71',
      weight: 14,
      minSpeed: 210,
      maxSpeed: 300,
    },
    {
      type: 'strawberry',
      name: 'Strawberry',
      points: 3,
      radius: 18,
      color: '#ff2d55',
      weight: 14,
      minSpeed: 220,
      maxSpeed: 310,
    },
    {
      type: 'pineapple',
      name: 'Pineapple',
      points: 4,
      radius: 25,
      color: '#f1c40f',
      weight: 10,
      minSpeed: 225,
      maxSpeed: 315,
    },
    {
      type: 'mango',
      name: 'Mango',
      points: 4,
      radius: 22,
      color: '#ff9f0a',
      weight: 10,
      minSpeed: 215,
      maxSpeed: 305,
    },
    {
      type: 'grapes',
      name: 'Grapes',
      points: 4,
      radius: 21,
      color: '#af52de',
      weight: 10,
      minSpeed: 210,
      maxSpeed: 300,
    },
    {
      type: 'peach',
      name: 'Peach',
      points: 5,
      radius: 21,
      color: '#ff9a9e',
      weight: 8,
      minSpeed: 230,
      maxSpeed: 320,
    },
    {
      type: 'kiwi',
      name: 'Kiwi',
      points: 5,
      radius: 19,
      color: '#8e44ad',
      weight: 8,
      minSpeed: 235,
      maxSpeed: 325,
    },
    {
      type: 'cherry',
      name: 'Cherries',
      points: 4,
      radius: 21,
      color: '#e70b3e',
      weight: 10,
      minSpeed: 200,
      maxSpeed: 290,
    },
    {
      type: 'dragon',
      name: 'Dragon Fruit',
      points: 6,
      radius: 23,
      color: '#ff2dac',
      weight: 6,
      minSpeed: 200,
      maxSpeed: 290,
    },
    {
      type: 'golden',
      name: 'Golden Fruit',
      points: 10,
      radius: 25,
      color: '#ffd700',
      glow: '#ff8c00',
      weight: 6, // Rare golden bonus fruit
      minSpeed: 260,
      maxSpeed: 360,
      isBonus: true,
    },
  ],

  SPECIAL_FRUITS: {
    RAINBOW_BERRY: {
      type: 'rainbow_berry',
      name: 'Rainbow Berry',
      points: 12,
      radius: 21,
      color: '#ff007f',
      glow: '#00f2fe',
      isSpecial: true,
      minSpeed: 210,
      maxSpeed: 300,
    },
    SLOWMO_PLUM: {
      type: 'slowmo_plum',
      name: 'Slow-Mo Plum',
      points: 8,
      radius: 22,
      color: '#bf5af2',
      glow: '#8e44ad',
      isSpecial: true,
      minSpeed: 190,
      maxSpeed: 280,
    },
  },

  BOMB: {
    radius: 24,
    color: '#1c1c1e',
    fuseColor: '#ff9500',
    sparkColor: '#ff2d55',
    minSpeed: 210,
    maxSpeed: 340,
  },

  // Combo Multipliers based on consecutive catches
  COMBO: {
    THRESHOLDS: [
      { catches: 0, multiplier: 1 },
      { catches: 5, multiplier: 2 },
      { catches: 10, multiplier: 3 },
      { catches: 20, multiplier: 4 },
    ],
  },

  // Progressive Level scaling based on score
  LEVELS: [
    { level: 1, minScore: 0, spawnInterval: 1.25, speedMult: 1.0, bombProb: 0.08 },
    { level: 2, minScore: 20, spawnInterval: 1.05, speedMult: 1.15, bombProb: 0.12 },
    { level: 3, minScore: 50, spawnInterval: 0.88, speedMult: 1.3, bombProb: 0.16 },
    { level: 4, minScore: 100, spawnInterval: 0.72, speedMult: 1.48, bombProb: 0.22 },
    { level: 5, minScore: 180, spawnInterval: 0.58, speedMult: 1.68, bombProb: 0.28 },
    { level: 6, minScore: 300, spawnInterval: 0.45, speedMult: 1.9, bombProb: 0.34 },
  ],

  // Game Modes
  MODES: {
    CLASSIC: 'classic',
    TIME_RUSH: 'time_rush',
    ENDLESS: 'endless',
    CHALLENGE: 'challenge',
    ZEN: 'zen',
  },

  // Mode Specific Configuration Parameters
  TIME_RUSH: {
    DURATION: 60.0, // 60-Second Countdown
    ACCELERATION_FACTOR: 0.005, // Gradually speeds up spawning as timer ticks down
  },

  ENDLESS: {
    MAX_LIVES: 3,
    DEFAULT_LIVES: 3,
  },

  // Power-Ups Configuration
  POWERUPS: {
    SPAWN_PROBABILITY: 0.12, // 12% spawn chance when entity spawns
    SHIELD: { type: 'shield', name: 'Shield', duration: 12, color: '#329afd' },
    DOUBLE: { type: 'double', name: 'Double score', duration: 7, color: '#ffd433' },
    LIFE: { type: 'life', name: 'Extra life', duration: 0, color: '#ff416c' },
    MAGNET: {
      type: 'magnet',
      name: 'Fruit Magnet',
      duration: 6.0,
      radius: 22,
      color: '#bf5af2',
      glow: '#d0fd38',
      minSpeed: 190,
      maxSpeed: 270,
      pullRadius: 220,
      pullForce: 450,
    },
    FREEZE: {
      type: 'freeze',
      name: 'Ice Freeze',
      duration: 5.0,
      radius: 22,
      color: '#64d2ff',
      glow: '#00f2fe',
      minSpeed: 190,
      maxSpeed: 270,
      slowFactor: 0.5, // Slows falling items to 50% speed
    },
  },

  GOLDEN_EFFECT: {
    DURATION: 5.0, // Seconds temporary bonus aura lasts
  },

  STORAGE_KEYS: {
    HIGH_SCORE: 'fcr_high_score_v1',
    HIGH_SCORE_TIME_RUSH: 'fcr_high_score_time_v1',
    HIGH_SCORE_ENDLESS: 'fcr_high_score_endless_v1',
    BEST_COMBO: 'fcr_best_combo_v1',
    SETTINGS: 'fcr_settings_v1',
  },

  DEFAULT_SETTINGS: {
    master: 0.75,
    muted: false,
    zenScore: true,
    sfxEnabled: true,
    sfxVolume: 0.8,
    musicEnabled: true,
    musicVolume: 0.5,
    sensitivity: 1.0,
    reducedMotion: false,
  },
};

/**
 * Get current combo multiplier for consecutive catches count
 * @param {number} catches
 * @returns {number} Multiplier (1x, 2x, 3x, 4x)
 */
export function getComboMultiplier(catches) {
  const thresholds = CONFIG.COMBO.THRESHOLDS;
  let mult = 1;
  for (let i = thresholds.length - 1; i >= 0; i--) {
    if (catches >= thresholds[i].catches) {
      mult = thresholds[i].multiplier;
      break;
    }
  }
  return mult;
}

/**
 * Get level configuration based on current score
 * @param {number} score
 * @returns {Object} Level settings object
 */
export function getLevelConfig(score) {
  const levels = CONFIG.LEVELS;
  let config = levels[0];
  for (let i = levels.length - 1; i >= 0; i--) {
    if (score >= levels[i].minScore) {
      config = levels[i];
      break;
    }
  }
  return config;
}
