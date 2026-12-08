// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and full time.
//
// ?seed=N fixes the random pattern. ?shot=start|play|goal|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a
// screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_END, EVENT_GOAL, EVENT_KICK } from './world.js';
import { ACTION_CONFIRM, ACTION_PASS, ACTION_PAUSE, ACTION_RESTART, ACTION_SHOOT, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, playGoal, playKick, playKickoff, playWhistle } from './audio.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, 1.5);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let pointerTarget = null; // field coords the controlled player runs toward, or null
  let pointerPass = null; // field coords to pass the ball toward, consumed on the next step
  let pendingShoot = false; // one-shot presses, stashed here so step() sees them
  let pendingPass = false;

  // Screen readers (and anyone watching the page's text) hear the screen changes and goals.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    ensureAudio();
    world.reset();
    pointerTarget = null;
    pointerPass = null;
    accumulator = 0;
    screen = SCREEN_PLAY;
    playKickoff();
    announce('Playing. Cirebon Sunset versus Jakarta Rain. 90 seconds.');
  }

  function endGame() {
    screen = SCREEN_OVER;
    playWhistle();
    const s = world.state;
    const winner = s.scoreHome > s.scoreAway ? 'Cirebon Sunset win'
      : s.scoreAway > s.scoreHome ? 'Jakarta Rain win' : 'A draw';
    announce(`Full time. ${s.scoreHome} to ${s.scoreAway}. ${winner}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    const wasPlaying = screen === SCREEN_PLAY;
    const pointer = input.takePointer();
    if (pointer) {
      ensureAudio();
      const field = renderer.screenToField(pointer.x, pointer.y);
      const s = world.state;
      const controlled = s.players[s.controlled];
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) { startGame(); return; }
      if (Math.hypot(controlled.x - s.ball.x, controlled.y - s.ball.y) < 50) pointerPass = field;
      else pointerTarget = field;
    }
    if (actions & ACTION_RESTART && screen !== SCREEN_TITLE) startGame();
    else if (actions & (ACTION_CONFIRM | ACTION_SHOOT) && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) {
      // Space both starts the match and shoots: on the title / full-time screens it
      // only starts it, so the kickoff is not also an instant shot.
      startGame();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    }
    if (actions & ACTION_SHOOT && wasPlaying) pendingShoot = true;
    if (actions & ACTION_PASS && wasPlaying) pendingPass = true;
  }

  function step() {
    const move = input.moveVector();
    if (move.x !== 0 || move.y !== 0) pointerTarget = null;
    const s = world.state;
    const controlled = s.players[s.controlled];
    if (pointerTarget && Math.hypot(controlled.x - pointerTarget.x, controlled.y - pointerTarget.y) < 12) {
      pointerTarget = null;
    }
    const worldInput = {
      move,
      sprint: input.sprinting(),
      shoot: pendingShoot,
      pass: pendingPass,
      passDir: move,
      pointer: pointerTarget,
      pointerPass,
    };
    pendingShoot = false;
    pendingPass = false;
    pointerPass = null;
    const events = world.step(STEP, worldInput);
    if (events & EVENT_KICK) playKick();
    if (events & EVENT_GOAL) {
      playGoal();
      announce(`${world.state.celebrationText} ${world.state.scoreHome} to ${world.state.scoreAway}.`);
    }
    if (events & EVENT_END) endGame();
    return events;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_PLAY) {
      while (accumulator >= STEP && screen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, now / 1000);
  }

  // Leaving the tab pauses a running game rather than letting the clock run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Senja Stadium. Press Space or click to kick off.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
