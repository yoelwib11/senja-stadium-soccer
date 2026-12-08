// Every tuning number, team and colour in one place. The playfield is a fixed 1280x720
// logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. A match lasts 90 seconds of play.

export const FIELD = { width: 1280, height: 720 };

/** The pitch rectangle inside the field (stands and scoreboard sit above it). */
export const PITCH = { x: 48, y: 108, width: 1184, height: 564 };
export const GOAL = { mouth: 150, depth: 30 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A full match, in seconds of play. */
export const MATCH_SECONDS = 90;

/** Seconds the goal celebration lasts before the next kickoff. */
export const CELEBRATION_SECONDS = 2.4;

export const PLAYER = {
  radius: 14,
  speed: 265,
  sprintSpeed: 345,
  accel: 2400,
  staminaDrain: 26,
  staminaRegen: 13,
};

export const BALL = {
  radius: 9,
  friction: 1.15,
  maxSpeed: 980,
  dribblePush: 1.12,
  shootSpeed: 780,
  shootRise: 300,
  passSpeed: 540,
  stopSpeed: 12,
};

export const AI = {
  /** How close the nearest chaser must get before it can win the ball. */
  chaseRadius: 320,
  /** An AI shooter only pulls the trigger inside this range of the goal. */
  shootRange: 300,
  shootCooldown: 1.6,
  /** Goalkeeper's sideways range from the goal centre, in pixels. */
  keeperRange: 62,
};

export const TEAMS = {
  home: { name: 'CIREBON SUNSET', short: 'SUNSET', color: '#ff7a1a', dark: '#c85a00', trim: '#ffd23f', attack: 1 },
  away: { name: 'JAKARTA RAIN', short: 'RAIN', color: '#2b7de9', dark: '#1756ad', trim: '#bfe3ff', attack: -1 },
};

/** Formation slots as fractions of the pitch, from each team's own goal outward. */
export const FORMATION = [
  { role: 'GK', fx: 0.04, fy: 0.5 },
  { role: 'DF', fx: 0.22, fy: 0.26 },
  { role: 'DF', fx: 0.22, fy: 0.74 },
  { role: 'MF', fx: 0.44, fy: 0.5 },
  { role: 'FW', fx: 0.64, fy: 0.5 },
];

export const PALETTE = {
  backdrop: '#1a0e2e',
  skyTop: '#2b1055',
  skyMid: '#7597de',
  skyLow: '#ff9a3c',
  sun: '#ffd23f',
  stand: '#241640',
  standRoof: '#160b28',
  pitchA: '#3f9e4d',
  pitchB: '#379147',
  line: 'rgba(255,255,255,0.92)',
  net: 'rgba(255,255,255,0.85)',
  post: '#f5f5f5',
  ball: '#ffffff',
  ballMark: '#222222',
  panel: 'rgba(16,10,32,0.88)',
  board: '#120a24',
  boardEdge: '#ff9a3c',
  text: '#ffffff',
  muted: '#cfc6e8',
  gold: '#ffd23f',
  crowdA: '#ff8a5c',
  crowdB: '#7ec8ff',
  crowdC: '#ffe066',
  crowdD: '#ff6b9d',
  crowdE: '#9dff8a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Crowd dots are seeded once per page load, so every frame draws the same stands. */
export const CROWD_ROWS = 3;
export const CROWD_PER_ROW = 64;
