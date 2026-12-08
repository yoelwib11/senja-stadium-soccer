// The game's rules and state, with no drawing and no browser in it: two 5-a-side teams,
// the ball's physics (friction, a rising shot, a shadow on the ground), AI teammates and
// opponents that chase, press, defend and shoot, stamina and sprinting, goals with a
// celebration, the 90-second clock and the final whistle. step() advances one fixed step
// and returns what happened as bit flags, so the caller can react (and play sounds)
// without the world knowing about screens or sound.

import { AI, BALL, CELEBRATION_SECONDS, FORMATION, GOAL, MATCH_SECONDS, PITCH, PLAYER, TEAMS } from './config.js';

export const EVENT_KICK = 1;
export const EVENT_GOAL = 2;
export const EVENT_END = 4;
export const EVENT_SAVE = 8;

const GOAL_Y = PITCH.y + PITCH.height / 2;
const MOUTH_HALF = GOAL.mouth / 2;

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }

export function createWorld(random) {
  const players = [];
  for (const side of ['home', 'away']) {
    const team = TEAMS[side];
    FORMATION.forEach((slot, i) => {
      const fx = side === 'home' ? slot.fx : 1 - slot.fx;
      players.push({
        team: side,
        role: slot.role,
        num: i + 1,
        x: 0, y: 0, vx: 0, vy: 0,
        anchorX: PITCH.x + fx * PITCH.width,
        anchorY: PITCH.y + slot.fy * PITCH.height,
        stamina: 100,
        isKeeper: slot.role === 'GK',
        shootTimer: 0,
      });
    });
  }
  const ball = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  const state = {
    players, ball,
    scoreHome: 0, scoreAway: 0,
    timeLeft: MATCH_SECONDS,
    phase: 'play', // 'play' | 'celebration' | 'over'
    celebration: 0,
    celebrationText: '',
    celebrationTeam: 'home',
    excitement: 0,
    controlled: 4, // index into players: the home forward at kickoff
    elapsed: 0,
    lastScorer: '',
  };

  function kickoffPositions() {
    for (const p of players) {
      p.x = p.anchorX; p.y = p.anchorY; p.vx = 0; p.vy = 0;
      p.stamina = 100;
    }
    ball.x = PITCH.x + PITCH.width / 2;
    ball.y = GOAL_Y;
    ball.z = 0; ball.vx = 0; ball.vy = 0; ball.vz = 0;
    state.controlled = 4;
  }

  function reset() {
    state.scoreHome = 0; state.scoreAway = 0;
    state.timeLeft = MATCH_SECONDS;
    state.elapsed = 0;
    state.phase = 'play';
    state.celebration = 0;
    state.celebrationText = '';
    state.excitement = 0;
    state.lastScorer = '';
    kickoffPositions();
  }

  function goalCentreX(attackingTeam) {
    return attackingTeam === 'home' ? PITCH.x + PITCH.width : PITCH.x;
  }

  function nearestPlayer(team, x, y, outfieldOnly) {
    let best = null; let bestD = Infinity;
    for (let i = 0; i < players.length; i += 1) {
      const p = players[i];
      if (p.team !== team) continue;
      if (outfieldOnly && p.isKeeper) continue;
      const d = dist(p.x, p.y, x, y);
      if (d < bestD) { bestD = d; best = { player: p, index: i, dist: d }; }
    }
    return best;
  }

  function movePlayer(p, tx, ty, dt, topSpeed) {
    const dx = tx - p.x; const dy = ty - p.y;
    const d = Math.hypot(dx, dy);
    if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
    const want = Math.min(topSpeed, d * 6);
    p.vx += (dx / d) * PLAYER.accel * dt;
    p.vy += (dy / d) * PLAYER.accel * dt;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > want) { p.vx = (p.vx / sp) * want; p.vy = (p.vy / sp) * want; }
    p.x = clamp(p.x + p.vx * dt, PITCH.x + 6, PITCH.x + PITCH.width - 6);
    p.y = clamp(p.y + p.vy * dt, PITCH.y + 6, PITCH.y + PITCH.height - 6);
  }

  function shootBall(fromX, fromY, team, power, spread) {
    const gx = goalCentreX(team);
    const gy = GOAL_Y + (random() - 0.5) * GOAL.mouth * 0.7;
    const dx = gx - fromX; const dy = gy - fromY;
    const len = Math.hypot(dx, dy) || 1;
    const ang = Math.atan2(dy, dx) + (random() - 0.5) * spread;
    ball.vx = Math.cos(ang) * power;
    ball.vy = Math.sin(ang) * power;
    ball.vz = BALL.shootRise * (0.7 + random() * 0.5);
    return EVENT_KICK;
  }

  function doShoot(team) {
    const carrier = nearestPlayer(team, ball.x, ball.y, false);
    if (!carrier || carrier.dist > 46 || ball.z > 30) return 0;
    return shootBall(ball.x, ball.y, team, BALL.shootSpeed, 0.14);
  }

  function doPass(team, dirX, dirY) {
    const carrier = nearestPlayer(team, ball.x, ball.y, false);
    if (!carrier || carrier.dist > 46 || ball.z > 30) return 0;
    let best = null; let bestScore = -Infinity;
    for (const p of players) {
      if (p.team !== team || p === carrier.player) continue;
      const dx = p.x - ball.x; const dy = p.y - ball.y;
      const len = Math.hypot(dx, dy) || 1;
      const align = (dx * dirX + dy * dirY) / len;
      const score = align * 2 - len / 600;
      if (score > bestScore) { bestScore = score; best = p; }
    }
    if (!best) return 0;
    const leadX = best.x + best.vx * 0.25;
    const leadY = best.y + best.vy * 0.25;
    const dx = leadX - ball.x; const dy = leadY - ball.y;
    const len = Math.hypot(dx, dy) || 1;
    ball.vx = (dx / len) * BALL.passSpeed;
    ball.vy = (dy / len) * BALL.passSpeed;
    ball.vz = 70;
    return EVENT_KICK;
  }

  function aiStep(p, dt) {
    p.shootTimer = Math.max(0, p.shootTimer - dt);
    const ownGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.width;
    const oppGoalX = goalCentreX(p.team);
    if (p.isKeeper) {
      // Stay on the goal line, tracking the ball sideways; rush out when it is close.
      const ballClose = Math.abs(ball.x - ownGoalX) < 170;
      const tx = ownGoalX + (p.team === 'home' ? 26 : -26);
      const ty = ballClose ? ball.y : clamp(ball.y, GOAL_Y - AI.keeperRange, GOAL_Y + AI.keeperRange);
      movePlayer(p, tx, ty, dt, PLAYER.speed * 0.95);
      return;
    }
    const nearest = nearestPlayer(p.team, ball.x, ball.y, true);
    const isChaser = nearest && nearest.player === p;
    if (isChaser) {
      movePlayer(p, ball.x, ball.y, dt, PLAYER.speed * 0.96);
      const dGoal = dist(ball.x, ball.y, oppGoalX, GOAL_Y);
      const dBall = dist(p.x, p.y, ball.x, ball.y);
      if (dBall < 42 && dGoal < AI.shootRange && p.shootTimer === 0) {
        p.shootTimer = AI.shootCooldown;
        shootBall(ball.x, ball.y, p.team, BALL.shootSpeed * (0.85 + random() * 0.15), 0.3);
      }
      return;
    }
    // Support: hold a shape between the ball and our goal, shifted toward the play.
    const cx = PITCH.x + PITCH.width / 2;
    const cy = GOAL_Y;
    const tx = clamp(p.anchorX + (ball.x - cx) * 0.28, PITCH.x + 20, PITCH.x + PITCH.width - 20);
    const ty = clamp(p.anchorY + (ball.y - cy) * 0.28, PITCH.y + 20, PITCH.y + PITCH.height - 20);
    movePlayer(p, tx, ty, dt, PLAYER.speed * 0.85);
  }

  function separatePlayers() {
    for (let i = 0; i < players.length; i += 1) {
      for (let j = i + 1; j < players.length; j += 1) {
        const a = players[i]; const b = players[j];
        const dx = b.x - a.x; const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = PLAYER.radius * 2 - 2;
        if (d > 0 && d < min) {
          const push = (min - d) / 2;
          const nx = dx / d; const ny = dy / d;
          a.x -= nx * push; a.y -= ny * push;
          b.x += nx * push; b.y += ny * push;
        }
      }
    }
  }

  function checkGoal() {
    const top = GOAL_Y - MOUTH_HALF; const bottom = GOAL_Y + MOUTH_HALF;
    if (ball.x < PITCH.x && ball.y > top && ball.y < bottom && ball.z < 40) {
      // Away goal (left) — the home team scores.
      return 'home';
    }
    if (ball.x > PITCH.x + PITCH.width && ball.y > top && ball.y < bottom && ball.z < 40) {
      return 'away';
    }
    return null;
  }

  function scoreGoal(team) {
    if (team === 'home') { state.scoreHome += 1; state.lastScorer = TEAMS.home.name; }
    else { state.scoreAway += 1; state.lastScorer = TEAMS.away.name; }
    state.phase = 'celebration';
    state.celebration = CELEBRATION_SECONDS;
    state.celebrationTeam = team;
    state.celebrationText = `GOOOL! ${state.lastScorer} scores!`;
    state.excitement = 1;
    ball.vx = 0; ball.vy = 0; ball.vz = 0;
    ball.x = clamp(ball.x, PITCH.x - GOAL.depth + 8, PITCH.x + PITCH.width + GOAL.depth - 8);
  }

  /**
   * One fixed step. `input` is { move:{x,y}, sprint, shoot, pass, passDir:{x,y},
   * pointer:{x,y}|null } — the controlled player's orders. Returns EVENT_* flags.
   */
  function step(dt, input) {
    let events = 0;
    if (state.phase === 'over') return events;
    if (state.phase === 'celebration') {
      state.celebration -= dt;
      state.excitement = Math.max(0.25, state.excitement - dt * 0.25);
      // The ball rests in the net while the crowd cheers.
      ball.vx *= 0.9; ball.vy *= 0.9;
      ball.x += ball.vx * dt; ball.y += ball.vy * dt;
      if (state.celebration <= 0) {
        state.phase = 'play';
        state.excitement = 0.4;
        kickoffPositions();
      }
      return events;
    }

    state.elapsed += dt;
    state.timeLeft -= dt;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.phase = 'over';
      state.excitement = 0.7;
      return EVENT_END;
    }

    // --- the controlled player (home, orange) ---
    const controlled = players[state.controlled];
    const sprinting = input.sprint && controlled.stamina > 1;
    if (sprinting) controlled.stamina = Math.max(0, controlled.stamina - PLAYER.staminaDrain * dt);
    else controlled.stamina = Math.min(100, controlled.stamina + PLAYER.staminaRegen * dt);
    const speedScale = 0.72 + 0.28 * (controlled.stamina / 100);
    const topSpeed = (sprinting ? PLAYER.sprintSpeed : PLAYER.speed) * speedScale;
    if (input.pointer && !input.move.x && !input.move.y) {
      movePlayer(controlled, input.pointer.x, input.pointer.y, dt, topSpeed);
      if (dist(controlled.x, controlled.y, input.pointer.x, input.pointer.y) < 10) input.pointer = null;
    } else {
      const tx = controlled.x + input.move.x * 60;
      const ty = controlled.y + input.move.y * 60;
      movePlayer(controlled, tx, ty, dt, topSpeed);
    }
    if (input.shoot) events |= doShoot('home');
    if (input.pass) {
      const dir = input.passDir && (input.passDir.x || input.passDir.y)
        ? input.passDir
        : { x: TEAMS.home.attack, y: 0 };
      events |= doPass('home', dir.x, dir.y);
    }
    if (input.pointerPass) {
      const dx = input.pointerPass.x - ball.x; const dy = input.pointerPass.y - ball.y;
      const len = Math.hypot(dx, dy) || 1;
      const carrier = nearestPlayer('home', ball.x, ball.y, false);
      if (carrier && carrier.dist < 46 && ball.z < 30) {
        ball.vx = (dx / len) * BALL.passSpeed;
        ball.vy = (dy / len) * BALL.passSpeed;
        ball.vz = 70;
        events |= EVENT_KICK;
      }
    }

    // --- everyone else is AI ---
    for (let i = 0; i < players.length; i += 1) {
      if (i === state.controlled) continue;
      aiStep(players[i], dt);
    }
    separatePlayers();

    // Auto-switch control to the home outfield player nearest the ball.
    const cur = players[state.controlled];
    const near = nearestPlayer('home', ball.x, ball.y, true);
    if (near && near.player !== cur && near.dist < dist(cur.x, cur.y, ball.x, ball.y) - 34) {
      state.controlled = near.index;
    }

    // --- the ball ---
    const damp = Math.exp(-BALL.friction * dt);
    ball.vx *= damp; ball.vy *= damp;
    if (ball.z > 0 || ball.vz > 0) {
      ball.vz -= 900 * dt;
      ball.z += ball.vz * dt;
      if (ball.z <= 0) { ball.z = 0; ball.vz = 0; }
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > BALL.maxSpeed) { ball.vx = (ball.vx / speed) * BALL.maxSpeed; ball.vy = (ball.vy / speed) * BALL.maxSpeed; }

    // Dribble: a player running into a low ball pushes it along.
    for (const p of players) {
      if (ball.z > 26) continue;
      const d = dist(p.x, p.y, ball.x, ball.y);
      const min = PLAYER.radius + BALL.radius;
      if (d > 0 && d < min) {
        const nx = (ball.x - p.x) / d; const ny = (ball.y - p.y) / d;
        ball.x = p.x + nx * min; ball.y = p.y + ny * min;
        const push = Math.hypot(p.vx, p.vy) * BALL.dribblePush + 30;
        ball.vx = nx * Math.max(push, Math.hypot(ball.vx, ball.vy) * 0.6);
        ball.vy = ny * Math.max(push, Math.hypot(ball.vx, ball.vy) * 0.6);
        if (p.isKeeper && p.team === 'home') events |= EVENT_SAVE;
      }
    }

    // Walls: the ball bounces off the touchlines and off the goal line outside the mouth.
    const top = GOAL_Y - MOUTH_HALF; const bottom = GOAL_Y + MOUTH_HALF;
    if (ball.y < PITCH.y + BALL.radius) { ball.y = PITCH.y + BALL.radius; ball.vy = Math.abs(ball.vy) * 0.7; }
    if (ball.y > PITCH.y + PITCH.height - BALL.radius) { ball.y = PITCH.y + PITCH.height - BALL.radius; ball.vy = -Math.abs(ball.vy) * 0.7; }
    const scorer = checkGoal();
    if (scorer) { scoreGoal(scorer); return events | EVENT_GOAL; }
    if (ball.x < PITCH.x + BALL.radius) { ball.x = PITCH.x + BALL.radius; ball.vx = Math.abs(ball.vx) * 0.7; }
    if (ball.x > PITCH.x + PITCH.width - BALL.radius) { ball.x = PITCH.x + PITCH.width - BALL.radius; ball.vx = -Math.abs(ball.vx) * 0.7; }
    if (Math.hypot(ball.vx, ball.vy) < BALL.stopSpeed && ball.z === 0) { ball.vx = 0; ball.vy = 0; }

    state.excitement = Math.max(0, state.excitement - dt * 0.12);
    return events;
  }

  /** Stage helpers for the screenshot scenes (real game state, set directly). */
  function forceGoal(team) {
    if (team === 'home') state.scoreHome += 1; else state.scoreAway += 1;
    state.lastScorer = TEAMS[team].name;
    state.phase = 'celebration';
    state.celebration = 1.4;
    state.celebrationTeam = team;
    state.celebrationText = `GOOOL! ${state.lastScorer} scores!`;
    state.excitement = 1;
    ball.x = team === 'home' ? PITCH.x - 12 : PITCH.x + PITCH.width + 12;
    ball.y = GOAL_Y; ball.z = 0; ball.vx = 0; ball.vy = 0; ball.vz = 0;
  }

  function setClock(secondsLeft) { state.timeLeft = secondsLeft; state.elapsed = MATCH_SECONDS - secondsLeft; }
  function setScore(home, away) { state.scoreHome = home; state.scoreAway = away; }
  function endMatch() { state.timeLeft = 0; state.phase = 'over'; state.excitement = 0.7; }

  reset();
  return { state, reset, step, forceGoal, setClock, setScore, endMatch, kickoffPositions };
}
