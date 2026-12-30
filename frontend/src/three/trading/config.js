import * as THREE from 'three'

export const GREEN = 0x0ecb81
export const GREEN_LIGHT = 0x35e0a1
export const RED = 0xf6465d
export const BG = 0x05070d

export const TRACK_HALF_W = 11.5
export const CAR_Y = 0.11
export const CARS_TOTAL = 8
export const LOW_POWER_PARTICLE_COUNT = 500
export const FULL_PARTICLE_COUNT = 1800
export const TRAIL_COUNT = 46
export const LANE_CLEARANCE = 2.4
export const MIN_GAP = 0.0085
export const CHART_PANEL_WIDTH = 56
export const CHART_PANEL_HEIGHT = 38
export const CANDLE_COUNT = 28
export const CANDLE_SPACING = 1.75
export const CANDLE_DELAY_START = 0.04
export const CANDLE_DELAY_STEP = 0.075
export const FORWARD = new THREE.Vector3(0, 0, 1)
export const CENTER_15 = new THREE.Vector3(0, 0, 15)
export const CENTER_16 = new THREE.Vector3(0, 0, 16)

export const CHART_CFG = [
  {
    id: 'bull',
    title: 'EUR/USD · M15',
    sub: '+2.48%',
    bias: 1.9,
    seed: 7,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [-6, -2, 34], look: [0, -1, 0], roll: 0 },
      { p: 0.5, pos: [8, 5, 24], look: [2, 2, 0], roll: -0.04 },
      { p: 1.0, pos: [0, 2, 42], look: [0, 2, 0], roll: 0 },
    ],
  },
  {
    id: 'crash',
    title: 'NAS100 · M5',
    sub: '-3.12%',
    bias: -1.95,
    seed: 13,
    accent: RED,
    neon: RED,
    kf: [
      { p: 0.0, pos: [8, 6, 34], look: [0, 2, 0], roll: 0 },
      { p: 0.5, pos: [-8, -5, 24], look: [-2, -3, 0], roll: 0.04 },
      { p: 1.0, pos: [0, -2, 42], look: [0, -2, 0], roll: 0 },
    ],
  },
  {
    id: 'gold',
    title: 'XAU/USD · H1',
    sub: '+1.86%',
    bias: 1.55,
    seed: 21,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [-8, -4, 30], look: [-1, -1, 0], roll: 0.03 },
      { p: 0.5, pos: [9, 3, 22], look: [3, 1, 0], roll: -0.04 },
      { p: 1.0, pos: [0, 0, 40], look: [0, 0, 0], roll: 0 },
    ],
  },
  {
    id: 'volatility',
    title: 'GBP/USD · M5',
    sub: '±0.64%',
    bias: 0.05,
    seed: 34,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [0, 0, 40], look: [0, 0, 0], roll: 0 },
      { p: 0.5, pos: [5, -4, 26], look: [0, 0, 0], roll: -0.05 },
      { p: 1.0, pos: [-4, 3, 42], look: [0, 0, 0], roll: 0 },
    ],
  },
  {
    id: 'btc',
    title: 'BTC/USDT · H4',
    sub: '+5.42%',
    bias: 2.1,
    seed: 55,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [10, -6, 30], look: [2, 0, 0], roll: -0.03 },
      { p: 0.5, pos: [-8, 6, 24], look: [-2, 3, 0], roll: 0.04 },
      { p: 1.0, pos: [0, 3, 44], look: [0, 2, 0], roll: 0 },
    ],
  },
  {
    id: 'moon',
    title: 'VETHER/USD · 1M',
    sub: '+184.0%',
    bias: 2.05,
    seed: 77,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [-8, -2, 34], look: [2, 0, 0], roll: 0 },
      { p: 0.5, pos: [0, 8, 28], look: [8, 8, 0], roll: -0.03 },
      { p: 1.0, pos: [4, 14, 36], look: [6, 12, 0], roll: 0.02 },
    ],
  },
  {
    id: 'crash2',
    title: 'EUR/GBP · M15',
    sub: '-1.86%',
    bias: -1.85,
    seed: 91,
    accent: RED,
    neon: RED,
    kf: [
      { p: 0.0, pos: [-8, 6, 34], look: [-1, 2, 0], roll: 0 },
      { p: 0.5, pos: [8, -4, 24], look: [2, -3, 0], roll: 0.045 },
      { p: 1.0, pos: [0, -2, 42], look: [0, -2, 0], roll: 0 },
    ],
  },
  {
    id: 'side2',
    title: 'USD/JPY · H1',
    sub: '±0.38%',
    bias: 0.02,
    seed: 102,
    accent: GREEN,
    neon: GREEN_LIGHT,
    kf: [
      { p: 0.0, pos: [6, 2, 40], look: [0, 0, 0], roll: 0 },
      { p: 0.5, pos: [-5, -3, 27], look: [0, 0, 0], roll: 0.04 },
      { p: 1.0, pos: [3, 4, 42], look: [0, 0, 0], roll: 0 },
    ],
  },
]

export const SAT_CFG = [
  { id: 'sat1', title: 'USD/CHF · H1', sub: '+0.42%', bias: 1.35, seed: 201, accent: GREEN, neon: GREEN_LIGHT },
  { id: 'sat2', title: 'ETH/USDT · M5', sub: '+1.28%', bias: 1.55, seed: 202, accent: GREEN, neon: GREEN_LIGHT },
  { id: 'sat3', title: 'AUD/USD · M15', sub: '-0.67%', bias: -1.4, seed: 203, accent: RED, neon: RED },
  { id: 'sat4', title: 'DXY · H4', sub: '-0.31%', bias: -1.1, seed: 204, accent: RED, neon: RED },
]

export const SAT_PLACEMENTS = [
  { pos: [-37, 10, -18], rotY: 0.36, scale: 0.5 },
  { pos: [37, 9, -20], rotY: -0.36, scale: 0.5 },
  { pos: [-34, -12, -26], rotY: 0.3, scale: 0.46 },
  { pos: [34, -13, -28], rotY: -0.3, scale: 0.46 },
]

export const DECK = [
  { type: 'chart', dur: 2.6 },
  { type: 'race', variant: 'wide', dur: 2.6 },
  { type: 'chart', dur: 2.6 },
  { type: 'race', variant: 'chase', dur: 2.2 },
  { type: 'chart', dur: 2.6 },
  { type: 'race', variant: 'chaseLow', dur: 2.2 },
  { type: 'chart', dur: 2.6 },
  { type: 'leaderboard', dur: 2.4 },
  { type: 'chart', dur: 2.6 },
  { type: 'race', variant: 'side', dur: 2.4 },
  { type: 'chart', dur: 2.6 },
  { type: 'race', variant: 'finish', dur: 6.0 },
  { type: 'podium', dur: 3.0 },
  { type: 'chart', moon: true, dur: 2.8 },
  { type: 'chart', dur: 2.6 },
]

export const RIVAL_DEFS = [
  { name: 'APEX', body: 0x6e1026, neon: 0xff3b5c, startGap: 0.1, baseSpeed: 0.076, lane: -7.36 },
  { name: 'NITRO', body: 0x0b3557, neon: 0x00d2ff, startGap: 0.17, baseSpeed: 0.0755, lane: -4.41 },
  { name: 'QUANT', body: 0x63500c, neon: 0xf0b90b, startGap: 0.24, baseSpeed: 0.075, lane: -1.47 },
  { name: 'TURBO', body: 0x392061, neon: 0xa55eea, startGap: 0.31, baseSpeed: 0.0745, lane: 1.47 },
  { name: 'ZENITH', body: 0x37414f, neon: 0xe8eef5, startGap: 0.38, baseSpeed: 0.074, lane: 4.41 },
  { name: 'ONYX', body: 0x5a3410, neon: 0xff8a3d, startGap: 0.45, baseSpeed: 0.0735, lane: 7.36 },
  { name: 'VORTEX', body: 0x5a1c40, neon: 0xff66c4, startGap: 0.52, baseSpeed: 0.073, lane: 10.3 },
]

export const PLAYER_DEF = {
  name: 'VETHER',
  body: 0x0a3a28,
  neon: GREEN_LIGHT,
  startGap: 0,
  baseSpeed: 0.0785,
  lane: -10.3,
}

export const LANES = [-10.3, -7.36, -4.41, -1.47, 1.47, 4.41, 7.36, 10.3]
