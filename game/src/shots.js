// The screenshot scenes behind ?shot=start|play|goal|end. Each one plays the real rules
// forward from a fresh world for a fixed number of steps, steered by a simple autopilot
// (the controlled forward chases the ball and shoots inside range), so the frame is what
// a real match looks like and the same seed always gives the same frame. The goal scene
// stages a real celebration state: the ball in the net, the score updated, the crowd up.

import { GOAL, MATCH_SECONDS, PITCH, STEP } from './config.js';
import { EVENT_GOAL } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 34;

function autopilotInput(world) {
  const state = world.state;
  const controlled = state.players[state.controlled];
  const ball = state.ball;
  const dx = ball.x - controlled.x;
  const dy = ball.y - controlled.y;
  const len = Math.hypot(dx, dy) || 1;
  const goalX = PITCH.x + PITCH.width;
  const goalY = PITCH.y + PITCH.height / 2;
  const distGoal = Math.hypot(goalX - ball.x, goalY - ball.y);
  const distBall = Math.hypot(dx, dy);
  return {
    move: { x: dx / len, y: dy / len },
    sprint: distBall > 120,
    shoot: distBall < 44 && distGoal < 330,
    pass: false,
    passDir: { x: 1, y: 0 },
    pointer: null,
    pointerPass: null,
  };
}

/**
 * Set `world` to the named scene (start, play, goal or end; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) {
      const events = world.step(STEP, autopilotInput(world));
      if (world.state.phase === 'over') break;
      if (events & EVENT_GOAL) {
        // Keep playing after the celebration so the frame is mid-match, not a banner.
        for (let j = 0; j < 3 / STEP; j += 1) world.step(STEP, autopilotInput(world));
        break;
      }
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'goal') {
    world.setScore(0, 0);
    world.setClock(47);
    world.forceGoal('home'); // forceGoal adds the goal: 1-0, ball in the net, crowd up.
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    world.setScore(2, 1);
    world.endMatch();
    return { screen: SCREEN_OVER };
  }
  return { screen: SCREEN_TITLE };
}
