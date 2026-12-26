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
 * Converts a 2x sprite-sheet frame to the CSS geometry used by the browser
 * overlay. The sheet uses the same half-resolution scale as its viewport, so
 * the viewport shows one complete frame instead of a single quadrant.
 * @param {[number, number]} frameSize Natural 2x frame size in pixels.
 * @param {number} frameCount Number of frames in the horizontal sheet.
 * @returns {{dims: [number, number], sheetSize: [number, number]}}
 */
export function raceRenderMetrics(frameSize, frameCount) {
  const width = frameSize[0] / 2;
  const height = frameSize[1] / 2;
  return {
    dims: [width, height],
    sheetSize: [width * frameCount, height],
  };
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
