// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. A sunset sky and two stands of crowd frame a striped green pitch with white
// markings, two goals with nets, readable kits, a ball that reads at speed (shadow on the
// ground, rising on a shot) and a scoreboard with team names, score and clock.

import { FIELD, FONT, GOAL, PALETTE, PITCH, PLAYER, TEAMS } from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const GOAL_Y = PITCH.y + PITCH.height / 2;
const MOUTH_HALF = GOAL.mouth / 2;
const PANEL = { width: 660, top: 150, line: 32, bottom: 76 };

function fmtClock(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0, ratio: 1 };

  // The crowd is seeded once, so every frame draws the same stands.
  const crowdRandom = createRandom(20261208);
  const crowdColors = [PALETTE.crowdA, PALETTE.crowdB, PALETTE.crowdC, PALETTE.crowdD, PALETTE.crowdE];
  const crowd = [];
  for (let row = 0; row < 2; row += 1) {
    for (let i = 0; i < 72; i += 1) {
      crowd.push({ x: 30 + i * 17 + crowdRandom() * 8, y: 68 + row * 18, color: crowdColors[Math.floor(crowdRandom() * crowdColors.length)], phase: crowdRandom() * 6.28 });
    }
  }
  for (let i = 0; i < 72; i += 1) {
    crowd.push({ x: 30 + i * 17 + crowdRandom() * 8, y: 688, color: crowdColors[Math.floor(crowdRandom() * crowdColors.length)], phase: crowdRandom() * 6.28 });
  }
  const confettiRandom = createRandom(77);
  const confetti = [];
  for (let i = 0; i < 46; i += 1) {
    confetti.push({ x: confettiRandom() * FIELD.width, y: confettiRandom() * 300, color: crowdColors[i % crowdColors.length], speed: 40 + confettiRandom() * 80, size: 5 + confettiRandom() * 5 });
  }

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.ratio = ratio;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align) {
    if (!fonts.has(size)) fonts.set(size, `bold ${size}px ${FONT}`);
    context.font = fonts.get(size);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }
  function plainText(value, x, y, size, color, align) {
    if (!fonts.has(`p${size}`)) fonts.set(`p${size}`, `${size}px ${FONT}`);
    context.font = fonts.get(`p${size}`);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }
  function roundRect(x, y, w, h, r) {
    context.beginPath();
    context.moveTo(x + r, y);
    context.arcTo(x + w, y, x + w, y + h, r);
    context.arcTo(x + w, y + h, x, y + h, r);
    context.arcTo(x, y + h, x, y, r);
    context.arcTo(x, y, x + w, y, r);
    context.closePath();
  }

  function drawSkyAndStands(state, time) {
    const sky = context.createLinearGradient(0, 56, 0, 108);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(0.55, PALETTE.skyMid);
    sky.addColorStop(1, PALETTE.skyLow);
    context.fillStyle = sky;
    context.fillRect(0, 56, FIELD.width, 52);
    // The setting sun over the far stand.
    context.fillStyle = PALETTE.sun;
    context.beginPath();
    context.arc(1150, 96, 20, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,210,63,0.25)';
    context.beginPath();
    context.arc(1150, 96, 30, 0, Math.PI * 2);
    context.fill();
    // Crowd: the dots jump when the crowd is excited (a goal, the final whistle).
    const bounce = 1 + state.excitement * 7;
    for (const dot of crowd) {
      const dy = Math.abs(Math.sin(time * 5 + dot.phase)) * bounce * state.excitement;
      context.fillStyle = dot.color;
      context.beginPath();
      context.arc(dot.x, dot.y - dy, 5, 0, Math.PI * 2);
      context.fill();
    }
    context.fillStyle = PALETTE.standRoof;
    context.fillRect(0, 56, FIELD.width, 6);
    context.fillRect(0, 676, FIELD.width, 4);
  }

  function drawPitch() {
    // Mowing stripes.
    const stripes = 8;
    for (let i = 0; i < stripes; i += 1) {
      context.fillStyle = i % 2 === 0 ? PALETTE.pitchA : PALETTE.pitchB;
      context.fillRect(PITCH.x + (i * PITCH.width) / stripes, PITCH.y, PITCH.width / stripes, PITCH.height);
    }
    context.strokeStyle = PALETTE.line;
    context.lineWidth = 3;
    context.strokeRect(PITCH.x, PITCH.y, PITCH.width, PITCH.height);
    // Halfway line, centre circle and spot.
    context.beginPath();
    context.moveTo(PITCH.x + PITCH.width / 2, PITCH.y);
    context.lineTo(PITCH.x + PITCH.width / 2, PITCH.y + PITCH.height);
    context.stroke();
    context.beginPath();
    context.arc(PITCH.x + PITCH.width / 2, GOAL_Y, 72, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.line;
    context.beginPath();
    context.arc(PITCH.x + PITCH.width / 2, GOAL_Y, 4, 0, Math.PI * 2);
    context.fill();
    // Penalty boxes, goal areas, penalty spots and corner arcs, both ends.
    for (const side of [0, 1]) {
      const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.width;
      const dir = side === 0 ? 1 : -1;
      context.strokeRect(Math.min(x0, x0 + dir * 150), GOAL_Y - 130, 150, 260);
      context.strokeRect(Math.min(x0, x0 + dir * 84), GOAL_Y - 78, 84, 156);
      context.beginPath();
      context.arc(x0 + dir * 108, GOAL_Y, 4, 0, Math.PI * 2);
      context.fill();
      for (const cy of [PITCH.y, PITCH.y + PITCH.height]) {
        context.beginPath();
        context.arc(side === 0 ? PITCH.x : PITCH.x + PITCH.width, cy, 18, 0, Math.PI * 2);
        context.stroke();
      }
    }
  }

  function drawGoal(side) {
    const x0 = side === 0 ? PITCH.x - GOAL.depth : PITCH.x + PITCH.width;
    const y0 = GOAL_Y - MOUTH_HALF;
    // Net: a white grid inside the goal frame.
    context.fillStyle = 'rgba(255,255,255,0.14)';
    context.fillRect(x0, y0, GOAL.depth, GOAL.mouth);
    context.strokeStyle = PALETTE.net;
    context.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      context.beginPath();
      context.moveTo(x0 + (i * GOAL.depth) / 5, y0);
      context.lineTo(x0 + (i * GOAL.depth) / 5, y0 + GOAL.mouth);
      context.stroke();
    }
    for (let i = 1; i < 6; i += 1) {
      context.beginPath();
      context.moveTo(x0, y0 + (i * GOAL.mouth) / 6);
      context.lineTo(x0 + GOAL.depth, y0 + (i * GOAL.mouth) / 6);
      context.stroke();
    }
    // Posts and crossbar.
    context.strokeStyle = PALETTE.post;
    context.lineWidth = 5;
    context.strokeRect(x0, y0, GOAL.depth, GOAL.mouth);
  }

  function drawScoreboard(state) {
    const w = 620; const h = 46; const x = (FIELD.width - w) / 2; const y = 6;
    context.fillStyle = PALETTE.board;
    roundRect(x, y, w, h, 10);
    context.fill();
    context.strokeStyle = PALETTE.boardEdge;
    context.lineWidth = 2;
    roundRect(x, y, w, h, 10);
    context.stroke();
    context.textBaseline = 'middle';
    // Home chip + name.
    context.fillStyle = TEAMS.home.color;
    roundRect(x + 12, y + 12, 22, 22, 5);
    context.fill();
    text(TEAMS.home.short, x + 42, y + h / 2 + 1, 20, PALETTE.text, 'left');
    // Score, big in the middle.
    text(`${state.scoreHome} — ${state.scoreAway}`, FIELD.width / 2, y + h / 2 + 1, 28, PALETTE.gold, 'center');
    // Away name + chip.
    text(TEAMS.away.short, x + w - 42, y + h / 2 + 1, 20, PALETTE.text, 'right');
    context.fillStyle = TEAMS.away.color;
    roundRect(x + w - 34, y + 12, 22, 22, 5);
    context.fill();
    // Clock to the right of the score.
    text(fmtClock(state.timeLeft), FIELD.width / 2 + 118, y + h / 2 + 1, 20, PALETTE.text, 'left');
    context.textBaseline = 'alphabetic';
  }

  function drawPlayers(state, time) {
    for (const p of state.players) {
      const team = TEAMS[p.team];
      // Shadow.
      context.fillStyle = 'rgba(0,0,0,0.25)';
      context.beginPath();
      context.ellipse(p.x + 2, p.y + PLAYER.radius - 2, PLAYER.radius, 5, 0, 0, Math.PI * 2);
      context.fill();
      // Kit.
      context.fillStyle = team.color;
      context.beginPath();
      context.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = team.trim;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(p.x, p.y, PLAYER.radius - 1, 0, Math.PI * 2);
      context.stroke();
      // Shirt number.
      context.textBaseline = 'middle';
      text(String(p.num), p.x, p.y + 1, 13, '#ffffff', 'center');
      context.textBaseline = 'alphabetic';
    }
    // The controlled player gets a gold ring, a marker and a stamina bar.
    const controlled = state.players[state.controlled];
    if (controlled) {
      context.strokeStyle = PALETTE.gold;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(controlled.x, controlled.y, PLAYER.radius + 6, 0, Math.PI * 2);
      context.stroke();
      const bob = Math.sin(time * 4) * 3;
      context.fillStyle = PALETTE.gold;
      context.beginPath();
      context.moveTo(controlled.x, controlled.y - PLAYER.radius - 16 + bob);
      context.lineTo(controlled.x - 7, controlled.y - PLAYER.radius - 26 + bob);
      context.lineTo(controlled.x + 7, controlled.y - PLAYER.radius - 26 + bob);
      context.closePath();
      context.fill();
      const bw = 40;
      context.fillStyle = 'rgba(0,0,0,0.55)';
      context.fillRect(controlled.x - bw / 2, controlled.y + PLAYER.radius + 6, bw, 6);
      context.fillStyle = controlled.stamina > 30 ? '#7ee787' : '#ff6b6b';
      context.fillRect(controlled.x - bw / 2, controlled.y + PLAYER.radius + 6, bw * (controlled.stamina / 100), 6);
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    const speed = Math.hypot(ball.vx, ball.vy);
    // Motion trail when the ball flies.
    if (speed > 420) {
      context.strokeStyle = 'rgba(255,255,255,0.5)';
      context.lineWidth = 3;
      context.beginPath();
      context.moveTo(ball.x - (ball.vx / speed) * 26, ball.y - (ball.vy / speed) * 26);
      context.lineTo(ball.x, ball.y);
      context.stroke();
    }
    // Shadow on the ground, shrinking as the ball rises.
    const shadowScale = Math.max(0.45, 1 - ball.z / 260);
    context.fillStyle = `rgba(0,0,0,${0.35 * shadowScale})`;
    context.beginPath();
    context.ellipse(ball.x, ball.y + 4, 11 * shadowScale, 4.5 * shadowScale, 0, 0, Math.PI * 2);
    context.fill();
    // The ball itself, lifted by its height.
    const by = ball.y - ball.z;
    context.fillStyle = PALETTE.ball;
    context.beginPath();
    context.arc(ball.x, by, 9, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = PALETTE.ballMark;
    context.lineWidth = 1.5;
    context.beginPath();
    context.arc(ball.x, by, 9, 0, Math.PI * 2);
    context.stroke();
    context.fillStyle = PALETTE.ballMark;
    context.beginPath();
    context.arc(ball.x, by, 3, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(ball.x - 5, by - 4, 1.8, 0, Math.PI * 2);
    context.arc(ball.x + 5, by - 4, 1.8, 0, Math.PI * 2);
    context.arc(ball.x - 5, by + 5, 1.8, 0, Math.PI * 2);
    context.arc(ball.x + 5, by + 5, 1.8, 0, Math.PI * 2);
    context.fill();
  }

  function drawCelebration(state, time) {
    if (state.phase !== 'celebration') return;
    // Confetti over the pitch while the crowd cheers.
    for (const piece of confetti) {
      const y = (piece.y + time * piece.speed) % 420;
      context.fillStyle = piece.color;
      context.fillRect(piece.x, 90 + y, piece.size, piece.size * 0.6);
    }
    context.textBaseline = 'middle';
    text(state.celebrationText, FIELD.width / 2, 300, 54, PALETTE.gold, 'center');
    text(`${TEAMS.home.short} ${state.scoreHome} — ${state.scoreAway} ${TEAMS.away.short}`, FIELD.width / 2, 352, 28, PALETTE.text, 'center');
    context.textBaseline = 'alphabetic';
  }

  function drawHint() {
    context.textBaseline = 'alphabetic';
    plainText('WASD / arrows move   •   Space shoot   •   X pass   •   Shift sprint   •   P pause   •   R restart   •   Click to pass', FIELD.width / 2, 706, 15, PALETTE.muted, 'center');
  }

  function drawPanel(title, lines, prompt) {
    const height = PANEL.top + lines.length * PANEL.line + PANEL.bottom;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 14);
    context.fill();
    context.strokeStyle = PALETTE.boardEdge;
    context.lineWidth = 2;
    roundRect(x, y, PANEL.width, height, 14);
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 46, PALETTE.gold, 'center');
    for (let index = 0; index < lines.length; index += 1) {
      plainText(lines[index], FIELD.width / 2, y + PANEL.top + index * PANEL.line, 20, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 36, 22, PALETTE.text, 'center');
  }

  const TITLE_LINES = [
    'Cirebon Sunset  vs  Jakarta Rain  —  5-a-side, 90 seconds',
    'Pass, press and shoot as the sun goes down over the stands.',
    'Move with WASD or arrow keys.  Space shoots, X passes,',
    'Shift sprints (watch your stamina), P pauses, R restarts.',
    'Click the pitch to pass toward the click.',
  ];
  const PAUSED_LINES = ['The sun is holding still for you.'];
  const OVER_LINES = ['', '', ''];

  /** Paint one frame: sky, stands, pitch, goals, players, ball, scoreboard and panels. */
  function draw(state, screen, time) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawSkyAndStands(state, time);
    drawPitch();
    drawGoal(0);
    drawGoal(1);
    drawPlayers(state, time);
    drawBall(state);
    drawCelebration(state, time);
    drawScoreboard(state);
    if (screen === SCREEN_TITLE) {
      drawPanel('SENJA STADIUM', TITLE_LINES, 'Press Space or click to kick off');
      return;
    }
    if (screen === SCREEN_PAUSED) drawPanel('Paused', PAUSED_LINES, 'Press P to resume');
    else if (screen === SCREEN_OVER) {
      const winner = state.scoreHome > state.scoreAway ? `${TEAMS.home.name} win the sunset!`
        : state.scoreAway > state.scoreHome ? `${TEAMS.away.name} win the sunset!`
        : 'A draw under the setting sun!';
      OVER_LINES[0] = `Full time:  ${TEAMS.home.short} ${state.scoreHome} — ${state.scoreAway} ${TEAMS.away.short}`;
      OVER_LINES[1] = winner;
      OVER_LINES[2] = '';
      drawPanel('FULL TIME', OVER_LINES, 'Press R to play again');
    } else {
      drawHint();
    }
  }

  /** Convert a pointer position in canvas CSS pixels to field coordinates. */
  function screenToField(cssX, cssY) {
    const deviceX = cssX * view.ratio;
    const deviceY = cssY * view.ratio;
    return { x: (deviceX - view.x) / view.scale, y: (deviceY - view.y) / view.scale };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, screenToField };
}
