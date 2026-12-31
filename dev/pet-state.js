/**
 * Event-driven state machine for the corgi desk pets.
 *
 *   static --typing--> typing --typing decay--> static
 *   static --long inactivity--> sleeping --activity--> waking
 *   waking --(typed while waking | still within typing window)--> typing
 *   waking --(no typing during the bounce)--> static
 *
 * It has no DOM, React, or timer-implementation dependencies so the timing
 * rules can be tested deterministically in Node. The browser entry embeds
 * this source through build-client.mjs.
 */
export const PET_PHASE = Object.freeze({
  STATIC: 'static',
  TYPING: 'typing',
  SLEEPING: 'sleeping',
  WAKING: 'waking',
});

export const PET_TIMING = Object.freeze({
  typingDecayMs: 1300,
  sleepAfterMs: 3 * 60 * 1000,
  wakeMs: 1800,
  barkMs: 1400,
  smileMs: 1600,
});

/**
 * Outfit variants, in double-click cycle order. 'original' is the photo pair,
 * 'newyear' is the red Tang suit, 'racing' is the kart-racing suit.
 */
export const PET_SKINS = Object.freeze(['original', 'newyear', 'racing']);

export function nextSkin(current) {
  const index = PET_SKINS.indexOf(current);
  return PET_SKINS[(index + 1) % PET_SKINS.length];
}

/**
 * Converts a 2x, multi-column sprite-sheet frame to the CSS geometry used by
 * the browser overlay. The CSS viewport shows exactly one complete frame.
 * @param {[number, number]} frameSize Natural 2x frame size in pixels.
 * @param {number} frameCount Number of frames in the sheet.
 * @param {number} [columns] Number of frame columns in the sheet.
 * @param {number} [scale] Optional display scale relative to the 1x CSS size.
 * @returns {{dims: [number, number], sheetSize: [number, number], columns: number, rows: number}}
 */
export function raceRenderMetrics(frameSize, frameCount, columns = 1, scale = 1) {
  const count = Math.max(1, Math.floor(frameCount));
  const cols = Math.max(1, Math.min(count, Math.floor(columns)));
  const rows = Math.ceil(count / cols);
  const zoom = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const width = Math.round((frameSize[0] / 2) * zoom);
  const height = Math.round((frameSize[1] / 2) * zoom);
  return {
    dims: [width, height],
    sheetSize: [width * cols, height * rows],
    columns: cols,
    rows,
  };
}

/**
 * Builds the discrete keyframes for a multi-column sprite sheet. A stepped
 * timing function holds each frame's position for its full slice of the loop.
 * @param {{dims: [number, number], columns: number}} metrics
 * @param {number} frameCount
 * @param {string} [name]
 * @returns {string}
 */
export function raceKeyframesCss(metrics, frameCount, name = 'corgi-race-play') {
  const { columns, dims } = metrics;
  const lines = [`@keyframes ${name} {`];
  for (let index = 0; index < frameCount; index += 1) {
    const x = -(index % columns) * dims[0];
    const y = -Math.floor(index / columns) * dims[1];
    const percent = ((index / frameCount) * 100).toFixed(4);
    lines.push(`  ${percent}% { background-position: ${x}px ${y}px; }`);
  }
  const last = frameCount - 1;
  const lastX = -(last % columns) * dims[0];
  const lastY = -Math.floor(last / columns) * dims[1];
  lines.push(`  100% { background-position: ${lastX}px ${lastY}px; }`);
  lines.push('}');
  return lines.join('\n');
}

function positiveFinite(value, fallback) {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

/**
 * @param {object} [options]
 * @param {{typingDecayMs?: number, sleepAfterMs?: number, wakeMs?: number}} [options.timing]
 * @param {() => number} [options.now]
 * @param {(callback: () => void, delay: number) => unknown} [options.setTimeout]
 * @param {(handle: unknown) => void} [options.clearTimeout]
 * @param {(phase: string) => void} [options.onPhaseChange]
 */
export function createPetController(options = {}) {
  const timing = options.timing || {};
  const typingDecayMs = positiveFinite(timing.typingDecayMs, PET_TIMING.typingDecayMs);
  const sleepAfterMs = positiveFinite(timing.sleepAfterMs, PET_TIMING.sleepAfterMs);
  const wakeMs = positiveFinite(timing.wakeMs, PET_TIMING.wakeMs);

  const now = typeof options.now === 'function' ? options.now : () => Date.now();
  const scheduleTimer = typeof options.setTimeout === 'function'
    ? options.setTimeout
    : (callback, delay) => setTimeout(callback, delay);
  const cancelTimer = typeof options.clearTimeout === 'function'
    ? options.clearTimeout
    : (handle) => clearTimeout(handle);
  const onPhaseChange = typeof options.onPhaseChange === 'function' ? options.onPhaseChange : () => {};

  let phase = PET_PHASE.STATIC;
  let lastActivityAt = now();
  let lastTypingAt = -Infinity;
  let wakingStartedAt = -Infinity;
  let timer = null;
  let disposed = false;

  function setPhase(next) {
    if (phase === next) return;
    phase = next;
    onPhaseChange(phase);
  }

  function nextDeadline() {
    if (phase === PET_PHASE.STATIC) return lastActivityAt + sleepAfterMs;
    if (phase === PET_PHASE.TYPING) {
      return Math.min(lastActivityAt + sleepAfterMs, lastTypingAt + typingDecayMs);
    }
    if (phase === PET_PHASE.WAKING) return wakingStartedAt + wakeMs;
    return Infinity;
  }

  function schedule(t) {
    if (timer !== null) {
      cancelTimer(timer);
      timer = null;
    }
    if (disposed || phase === PET_PHASE.SLEEPING) return;
    const deadline = nextDeadline();
    if (!Number.isFinite(deadline)) return;
    timer = scheduleTimer(() => {
      timer = null;
      advance(now());
    }, Math.max(0, deadline - t));
  }

  function settleWaking(t) {
    const typedWhileWaking = lastTypingAt >= wakingStartedAt;
    if (typedWhileWaking || t - lastTypingAt < typingDecayMs) {
      // A pet woken by typing first finishes its bounce, then gets a full
      // swaying turn so a short keypress or paste is still visibly answered.
      lastTypingAt = t;
      setPhase(PET_PHASE.TYPING);
    } else {
      setPhase(PET_PHASE.STATIC);
    }
  }

  function advance(t) {
    if (disposed) return;
    // The loop lets one timer callback finish a waking bounce and immediately
    // settle into typing (or static), without waiting for another timer turn.
    for (let guard = 0; guard < 4; guard += 1) {
      if (phase === PET_PHASE.WAKING) {
        if (t < wakingStartedAt + wakeMs) break;
        settleWaking(t);
        continue;
      }
      if (t >= lastActivityAt + sleepAfterMs) {
        setPhase(PET_PHASE.SLEEPING);
        break;
      }
      if (phase === PET_PHASE.TYPING && t >= lastTypingAt + typingDecayMs) {
        setPhase(PET_PHASE.STATIC);
        continue;
      }
      break;
    }
    schedule(t);
  }

  function noteActivity(kind = 'activity', at = now()) {
    const t = Number.isFinite(at) ? at : now();
    if (disposed) return phase;

    // Reconcile a timer that became overdue (for example while the page was
    // throttled in the background) before folding in the new activity. This
    // preserves the sleeping -> waking transition even when the timer callback
    // has not run yet.
    advance(t);

    lastActivityAt = t;
    if (kind === 'typing') lastTypingAt = t;

    if (phase === PET_PHASE.SLEEPING) {
      wakingStartedAt = t;
      setPhase(PET_PHASE.WAKING);
    } else if (phase === PET_PHASE.WAKING) {
      // Stay in the bounce; settleWaking() decides between a swaying turn and
      // static once the full wake animation has elapsed.
    } else if (kind === 'typing') {
      setPhase(PET_PHASE.TYPING);
    } else if (phase === PET_PHASE.TYPING && t - lastTypingAt >= typingDecayMs) {
      setPhase(PET_PHASE.STATIC);
    }

    schedule(t);
    return phase;
  }

  return {
    start() {
      if (!disposed) schedule(now());
    },
    noteActivity,
    noteTyping(at) {
      return noteActivity('typing', at);
    },
    sync() {
      advance(now());
    },
    getPhase() {
      return phase;
    },
    dispose() {
      disposed = true;
      if (timer !== null) {
        cancelTimer(timer);
        timer = null;
      }
    },
  };
}
