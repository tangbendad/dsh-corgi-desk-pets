import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createPetController, nextSkin, PET_PHASE, PET_SKINS, PET_TIMING, raceRenderMetrics,
} from '../pet-state.js';

class FakeClock {
  constructor(start = 1000) {
    this.t = start;
    this.nextId = 1;
    this.tasks = new Map();
  }

  now = () => this.t;

  setTimeout = (fn, delay) => {
    const id = this.nextId++;
    this.tasks.set(id, { fn, at: this.t + Math.max(0, delay) });
    return id;
  };

  clearTimeout = (id) => {
    this.tasks.delete(id);
  };

  advance(ms) {
    const end = this.t + ms;
    for (;;) {
      let next = null;
      for (const [id, task] of this.tasks) {
        if (task.at <= end && (next === null || task.at < next.task.at)) {
          next = { id, task };
        }
      }
      if (next === null) break;
      this.tasks.delete(next.id);
      this.t = next.task.at;
      next.task.fn();
    }
    this.t = end;
  }
}

function setup(timing = { typingDecayMs: 50, sleepAfterMs: 500, wakeMs: 100 }, start = 1000) {
  const clock = new FakeClock(start);
  const phases = [];
  const controller = createPetController({
    timing,
    now: clock.now,
    setTimeout: clock.setTimeout,
    clearTimeout: clock.clearTimeout,
    onPhaseChange: (phase) => phases.push(phase),
  });
  controller.start();
  return { clock, phases, controller };
}

test('typing sways until the decay window expires, then is completely static', () => {
  const { clock, phases, controller } = setup();
  controller.noteTyping(clock.now());
  assert.equal(controller.getPhase(), PET_PHASE.TYPING);
  clock.advance(49);
  assert.equal(controller.getPhase(), PET_PHASE.TYPING);
  clock.advance(1);
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
  assert.deepEqual(phases, ['typing', 'static']);
});

test('quiet static pets fall asleep after exactly the long-nap threshold', () => {
  const { clock, phases, controller } = setup({ sleepAfterMs: 500 });
  clock.advance(499);
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
  clock.advance(1);
  assert.equal(controller.getPhase(), PET_PHASE.SLEEPING);
  assert.deepEqual(phases, ['sleeping']);
  assert.equal(clock.tasks.size, 0);
});

test('any activity wakes a sleeper into a full bounce before it becomes static', () => {
  const { clock, phases, controller } = setup({ sleepAfterMs: 500, wakeMs: 100 });
  clock.advance(500);
  assert.equal(controller.getPhase(), PET_PHASE.SLEEPING);
  controller.noteActivity('activity', clock.now());
  assert.equal(controller.getPhase(), PET_PHASE.WAKING);
  clock.advance(99);
  assert.equal(controller.getPhase(), PET_PHASE.WAKING);
  clock.advance(1);
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
  assert.deepEqual(phases, ['sleeping', 'waking', 'static']);
});

test('typing wakes a sleeper into a bounce, then continues swaying, then stops', () => {
  const { clock, phases, controller } = setup({ sleepAfterMs: 500, wakeMs: 100, typingDecayMs: 150 });
  clock.advance(500);
  controller.noteTyping(clock.now());
  assert.equal(controller.getPhase(), PET_PHASE.WAKING);
  clock.advance(100);
  assert.equal(controller.getPhase(), PET_PHASE.TYPING);
  clock.advance(149);
  assert.equal(controller.getPhase(), PET_PHASE.TYPING);
  clock.advance(1);
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
  assert.deepEqual(phases, ['sleeping', 'waking', 'typing', 'static']);
});

test('one short input during sleep still gets a full sway turn after the wake bounce', () => {
  const { clock, phases, controller } = setup({ sleepAfterMs: 500, wakeMs: 100, typingDecayMs: 50 });
  clock.advance(500);
  controller.noteTyping(clock.now());
  clock.advance(49);
  controller.noteActivity('activity', clock.now());
  clock.advance(51);
  assert.equal(controller.getPhase(), PET_PHASE.TYPING);
  clock.advance(49);
  assert.equal(controller.getPhase(), PET_PHASE.TYPING);
  clock.advance(1);
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
  assert.deepEqual(phases, ['sleeping', 'waking', 'typing', 'static']);
});

test('continued typing during waking settles into typing and extends the sway', () => {
  const { clock, controller } = setup({ sleepAfterMs: 500, wakeMs: 100, typingDecayMs: 50 });
  clock.advance(500);
  controller.noteTyping(clock.now());
  clock.advance(80);
  controller.noteTyping(clock.now());
  clock.advance(20);
  assert.equal(controller.getPhase(), PET_PHASE.TYPING);
  clock.advance(49);
  assert.equal(controller.getPhase(), PET_PHASE.TYPING);
  clock.advance(1);
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
});

test('repeated activity resets the sleep countdown; typing also resets it', () => {
  const { clock, controller } = setup({ sleepAfterMs: 500, typingDecayMs: 50 });
  clock.advance(400);
  controller.noteActivity('activity', clock.now());
  clock.advance(400);
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
  controller.noteTyping(clock.now());
  clock.advance(200);
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
  clock.advance(299);
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
  clock.advance(1);
  assert.equal(controller.getPhase(), PET_PHASE.SLEEPING);
});

test('a delayed timer can be reconciled with sync without counting as wake activity', () => {
  const { clock, controller } = setup({ sleepAfterMs: 500 });
  clock.t += 650;
  controller.sync();
  assert.equal(controller.getPhase(), PET_PHASE.SLEEPING);
  controller.noteActivity('activity', clock.now());
  assert.equal(controller.getPhase(), PET_PHASE.WAKING);
});

test('activity arriving after an overdue sleep boundary still bounces out of sleep', () => {
  const { clock, phases, controller } = setup({ sleepAfterMs: 500, wakeMs: 100 });
  clock.t += 650; // the timer callback has not run yet
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
  controller.noteActivity('activity', clock.now());
  assert.equal(controller.getPhase(), PET_PHASE.WAKING);
  clock.advance(100);
  assert.equal(controller.getPhase(), PET_PHASE.STATIC);
  assert.deepEqual(phases, ['sleeping', 'waking', 'static']);
});

test('dispose clears the timer and makes later activity inert', () => {
  const { clock, phases, controller } = setup({ sleepAfterMs: 100 });
  controller.noteTyping(clock.now());
  controller.dispose();
  clock.advance(1000);
  assert.equal(clock.tasks.size, 0);
  assert.equal(controller.getPhase(), PET_PHASE.TYPING);
  assert.equal(controller.noteActivity('activity', clock.now()), PET_PHASE.TYPING);
  assert.deepEqual(phases, ['typing']);
});

test('default timing describes the documented 1.3 second settle and 3 minute nap', () => {
  assert.equal(PET_TIMING.typingDecayMs, 1300);
  assert.equal(PET_TIMING.sleepAfterMs, 180000);
  assert.equal(PET_TIMING.wakeMs, 1800);
  assert.equal(PET_TIMING.barkMs, 1400);
  assert.equal(PET_TIMING.smileMs, 1600);
});

test('skin cycle walks original -> newyear -> racing and wraps around', () => {
  assert.deepEqual([...PET_SKINS], ['original', 'newyear', 'racing']);
  assert.equal(nextSkin('original'), 'newyear');
  assert.equal(nextSkin('newyear'), 'racing');
  assert.equal(nextSkin('racing'), 'original');
  assert.equal(nextSkin('unknown'), 'original');
});

test('race sprite sheets use half-resolution CSS frames without cropping', () => {
  const left = raceRenderMetrics([270, 220], 51);
  assert.deepEqual(left, { dims: [135, 110], sheetSize: [6885, 110] });
  assert.equal(left.sheetSize[0], left.dims[0] * 51);
  assert.equal(left.sheetSize[1], left.dims[1]);

  const right = raceRenderMetrics([233, 181], 51);
  assert.deepEqual(right, { dims: [116.5, 90.5], sheetSize: [5941.5, 90.5] });
  assert.equal(right.sheetSize[0], right.dims[0] * 51);
  assert.equal(right.sheetSize[1], right.dims[1]);
});
