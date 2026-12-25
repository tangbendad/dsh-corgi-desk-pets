window.__ModuleLoader__.load({
  id: 'dsh-corgi-desk-pets',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    /*__PET_STATE__*/

    // Both cutouts come from the user's photo. build-client.mjs inlines them as
    // data URLs, so the pets never fetch anything from the network.
    const DOG_LEFT = '__DOG_LEFT_B64__';
    const DOG_RIGHT = '__DOG_RIGHT_B64__';
    const DOG_LEFT_SMILE = '__DOG_LEFT_SMILE_B64__';
    const DOG_RIGHT_SMILE = '__DOG_RIGHT_SMILE_B64__';
    const DOG_LEFT_SLEEP = '__DOG_LEFT_SLEEP_B64__';
    const DOG_RIGHT_SLEEP = '__DOG_RIGHT_SLEEP_B64__';
    const DOG_LEFT_SKIN1 = '__DOG_LEFT_SKIN1_B64__';
    const DOG_RIGHT_SKIN1 = '__DOG_RIGHT_SKIN1_B64__';
    const DOG_LEFT_SKIN2 = '__DOG_LEFT_SKIN2_B64__';
    const DOG_RIGHT_SKIN2 = '__DOG_RIGHT_SKIN2_B64__';
    const RACE_LEFT_SHEET = '__RACE_LEFT_B64__';
    const RACE_RIGHT_SHEET = '__RACE_RIGHT_B64__';

    // Natural 2x dimensions per side and outfit variant (CSS px = half).
    const DOG_DIMS = {
      left: { original: [135, 184], smile: [135, 184], sleep: [135, 184], newyear: [127, 184], racing: [132, 184] },
      right: { original: [115, 196], smile: [106, 196], sleep: [108, 196], newyear: [111, 196], racing: [105, 196] },
    };
    const RACE_DIMS = { left: [270, 220], right: [233, 181] };
    const RACE_FRAMES = 51;
    const raceAvailable = !!RACE_LEFT_SHEET && !!RACE_RIGHT_SHEET;

    const CSS = `
.corgi-pets {
  position: fixed;
  right: clamp(14px, 2.2vw, 30px);
  bottom: clamp(16px, 3vh, 28px);
  z-index: 20;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 18px;
  padding: 2px 12px 10px;
  line-height: 0;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  touch-action: none;
  --corgi-sway-left: 0deg;
  --corgi-sway-right: 0deg;
}
.corgi-pet-bubble {
  position: absolute;
  bottom: calc(100% + 10px);
  left: 50%;
  transform: translateX(-50%) scale(.86);
  padding: 4px 12px 5px;
  border: 2px solid #412d23;
  border-radius: 999px;
  background: #fffcf7;
  color: #3d2a21;
  font: 700 13px/1.25 'Microsoft YaHei UI', 'Microsoft YaHei', 'PingFang SC', sans-serif;
  letter-spacing: 1px;
  white-space: nowrap;
  opacity: 0;
  pointer-events: none;
  box-shadow: 0 2px 6px rgba(48, 34, 25, .18);
  transition: opacity .22s ease, transform .22s cubic-bezier(.3, 1.4, .5, 1);
  z-index: 5;
}
.corgi-pet-bubble::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -9px;
  width: 10px;
  height: 10px;
  transform: translateX(-50%) rotate(45deg);
  border-right: 2px solid #412d23;
  border-bottom: 2px solid #412d23;
  background: #fffcf7;
}
.corgi-pets[data-phase="typing"] .corgi-pet-bubble {
  opacity: 1;
  transform: translateX(-50%) scale(1);
}
.corgi-pet {
  position: relative;
  display: block;
  flex: 0 0 auto;
  pointer-events: auto;
  touch-action: none;
  cursor: grab;
}
.corgi-pets[data-dragging="true"] .corgi-pet {
  cursor: grabbing;
}
.corgi-pet--left {
  --corgi-w: 67.5px;
  --corgi-h: 92px;
  --corgi-jump: -20px;
  --corgi-tilt: -4deg;
  --corgi-wake-delay: 0ms;
}
.corgi-pet--right {
  --corgi-w: 57.5px;
  --corgi-h: 98px;
  --corgi-jump: -26px;
  --corgi-tilt: 4deg;
  --corgi-wake-delay: 140ms;
}
.corgi-pet__sway {
  position: relative;
  display: block;
  z-index: 1;
  transform-origin: 50% 96%;
  transform: rotate(var(--corgi-sway-left, 0deg));
}
.corgi-pet--right .corgi-pet__sway {
  transform: rotate(var(--corgi-sway-right, 0deg));
}
.corgi-pets[data-phase="typing"] .corgi-pet__sway {
  will-change: transform;
}
.corgi-pets[data-phase="typing"] .corgi-pet__photo {
  opacity: 0;
  transition: opacity .18s ease;
}
.corgi-pet__hop {
  position: relative;
  display: block;
  transform-origin: 50% 100%;
}
.corgi-pet__body {
  position: relative;
  display: block;
  width: var(--corgi-w);
  height: var(--corgi-h);
  transform-origin: 50% 100%;
}
.corgi-pet__photo,
.corgi-pet__shade {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  user-select: none;
  -webkit-user-drag: none;
  pointer-events: none;
  transform-origin: 50% 100%;
}
.corgi-pet__photo {
  z-index: 2;
  opacity: 1;
  transition: opacity .7s ease, transform .7s ease;
}
.corgi-pet__shade {
  z-index: 1;
  opacity: 0;
  transition: opacity .7s ease;
}
.corgi-pet__race {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background-repeat: no-repeat;
  background-position-x: 0;
  pointer-events: none;
  display: none;
  z-index: 3;
}
.corgi-pets[data-phase="typing"] .corgi-pet__race {
  display: block;
  animation: corgi-race-play 5.1s steps(51) infinite;
}
@keyframes corgi-race-play {
  from { background-position-x: 0; }
  to { background-position-x: var(--race-sheet-span); }
}
.corgi-pet__shadow {
  position: absolute;
  left: 10%;
  right: 10%;
  bottom: -4px;
  height: 9px;
  border-radius: 50%;
  background: radial-gradient(ellipse at center, rgba(24, 22, 20, .30) 0%, rgba(24, 22, 20, .16) 40%, rgba(24, 22, 20, 0) 72%);
  filter: blur(1px);
  opacity: .8;
  transform-origin: 50% 50%;
  z-index: 0;
}
.corgi-pets[data-phase="sleeping"] .corgi-pet__photo {
  opacity: 0;
  transform: scale(.985);
}
.corgi-pets[data-phase="sleeping"] .corgi-pet__shade {
  opacity: 1;
}
.corgi-pets[data-phase="sleeping"] .corgi-pet__body {
  animation: corgi-breathe 4.4s ease-in-out .8s infinite;
}
.corgi-pets[data-phase="sleeping"] .corgi-pet__shadow {
  animation: corgi-sleep-shadow 4.4s ease-in-out .8s infinite;
}
.corgi-pets[data-phase="waking"] .corgi-pet__photo {
  opacity: 0;
  transition: none;
  animation-name: corgi-wake-color;
  animation-duration: calc(${PET_TIMING.wakeMs}ms - var(--corgi-wake-delay, 0ms));
  animation-delay: var(--corgi-wake-delay, 0ms);
  animation-timing-function: cubic-bezier(.28, .72, .3, 1);
  animation-fill-mode: both;
}
.corgi-pets[data-phase="waking"] .corgi-pet__shade {
  opacity: 1;
  transition: none;
  animation-name: corgi-wake-shade;
  animation-duration: calc(${PET_TIMING.wakeMs}ms - var(--corgi-wake-delay, 0ms));
  animation-delay: var(--corgi-wake-delay, 0ms);
  animation-timing-function: ease;
  animation-fill-mode: both;
}
.corgi-pets[data-phase="waking"] .corgi-pet__hop {
  animation-name: corgi-wake-hop;
  animation-duration: calc(${PET_TIMING.wakeMs}ms - var(--corgi-wake-delay, 0ms));
  animation-delay: var(--corgi-wake-delay, 0ms);
  animation-timing-function: cubic-bezier(.24, .74, .28, 1);
  animation-fill-mode: both;
}
.corgi-pets[data-phase="waking"] .corgi-pet__shadow {
  animation-name: corgi-wake-shadow;
  animation-duration: calc(${PET_TIMING.wakeMs}ms - var(--corgi-wake-delay, 0ms));
  animation-delay: var(--corgi-wake-delay, 0ms);
  animation-timing-function: cubic-bezier(.24, .74, .28, 1);
  animation-fill-mode: both;
}
@keyframes corgi-breathe {
  0%, 100% { transform: scale(1, .985); }
  50% { transform: scale(1.012, 1); }
}
@keyframes corgi-sleep-shadow {
  0%, 100% { transform: scaleX(.96); opacity: .48; }
  50% { transform: scaleX(1.02); opacity: .58; }
}
@keyframes corgi-wake-hop {
  0% { transform: translateY(0) scale(1.06, .90); }
  14% { transform: translateY(2px) scale(1.13, .82); }
  42% { transform: translateY(var(--corgi-jump)) rotate(var(--corgi-tilt)) scale(.96, 1.07); }
  62% { transform: translateY(0) rotate(0deg) scale(1.055, .925); }
  78% { transform: translateY(-6px) rotate(0deg) scale(.985, 1.025); }
  90% { transform: translateY(0) rotate(0deg) scale(1.015, .985); }
  100% { transform: translateY(0) rotate(0deg) scale(1, 1); }
}
@keyframes corgi-wake-color {
  0%, 24% { opacity: 0; transform: translateY(4px) scale(.82); }
  48% { opacity: 1; transform: translateY(-2px) scale(1.06); }
  64% { opacity: 1; transform: translateY(0) scale(.975); }
  82%, 100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes corgi-wake-shade {
  0%, 30% { opacity: 1; transform: scale(1); }
  58% { opacity: .38; transform: scale(1.015); }
  78%, 100% { opacity: 0; transform: scale(1.015); }
}
@keyframes corgi-wake-shadow {
  0% { opacity: .55; transform: scaleX(1); }
  14% { opacity: .34; transform: scaleX(1.18); }
  42% { opacity: .24; transform: scaleX(.58); }
  62% { opacity: .86; transform: scaleX(1.08); }
  78% { opacity: .58; transform: scaleX(.94); }
  100% { opacity: .8; transform: scaleX(1); }
}
@media (prefers-reduced-motion: reduce) {
  .corgi-pets .corgi-pet__body,
  .corgi-pets .corgi-pet__hop,
  .corgi-pets .corgi-pet__photo,
  .corgi-pets .corgi-pet__shade,
  .corgi-pets .corgi-pet__shadow {
    animation: none !important;
    transition: none !important;
  }
  .corgi-pet__sway { transform: none !important; }
  .corgi-pets[data-phase="typing"] .corgi-pet__race { animation: none !important; display: none !important; }
  .corgi-pet-bubble { display: none !important; }
  .corgi-pets[data-phase="sleeping"] .corgi-pet__photo { opacity: 0 !important; transform: none !important; }
  .corgi-pets[data-phase="sleeping"] .corgi-pet__shade { opacity: 1 !important; }
  .corgi-pets[data-phase="sleeping"] .corgi-pet__shadow { opacity: .55 !important; }
  .corgi-pets[data-phase="waking"] .corgi-pet__photo { opacity: 1 !important; transform: none !important; }
  .corgi-pets[data-phase="waking"] .corgi-pet__shade { opacity: 0 !important; }
  .corgi-pets[data-phase="waking"] .corgi-pet__shadow { opacity: .8 !important; }
}`;

    const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
    const EDITABLE_SELECTOR = [
      'textarea',
      'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="file"]):not([type="range"]):not([type="color"])',
      '[contenteditable="true"]',
      '[contenteditable=""]',
      '[role="textbox"]',
    ].join(', ');

    function prefersReducedMotion() {
      return typeof window.matchMedia === 'function'
        && window.matchMedia(REDUCED_MOTION_QUERY).matches;
    }

    function isEditableTarget(target) {
      return !!(target && typeof target.closest === 'function' && target.closest(EDITABLE_SELECTOR));
    }

    const POSITION_STORAGE_KEY = 'corgi-desk-pets.position.v1';
    const VIEWPORT_MARGIN = 8;
    const DRAG_THRESHOLD = 4;

    function clampPosition(x, y, root) {
      const width = root.offsetWidth || 167;
      const height = root.offsetHeight || 110;
      const maxX = Math.max(VIEWPORT_MARGIN, window.innerWidth - width - VIEWPORT_MARGIN);
      const maxY = Math.max(VIEWPORT_MARGIN, window.innerHeight - height - VIEWPORT_MARGIN);
      return {
        x: Math.min(maxX, Math.max(VIEWPORT_MARGIN, x)),
        y: Math.min(maxY, Math.max(VIEWPORT_MARGIN, y)),
      };
    }

    function readSavedPosition() {
      try {
        const raw = window.localStorage.getItem(POSITION_STORAGE_KEY);
        if (!raw) return null;
        const value = JSON.parse(raw);
        if (!value || !Number.isFinite(value.x) || !Number.isFinite(value.y)) return null;
        return { x: value.x, y: value.y };
      } catch (error) {
        return null;
      }
    }

    function savePosition(position) {
      try {
        window.localStorage.setItem(POSITION_STORAGE_KEY, JSON.stringify(position));
      } catch (error) {}
    }

    const SKIN_STORAGE_KEY = 'corgi-desk-pets.skin.v1';

    function readSavedSkin() {
      try {
        const raw = window.localStorage.getItem(SKIN_STORAGE_KEY);
        return PET_SKINS.includes(raw) ? raw : 'original';
      } catch (error) {
        return 'original';
      }
    }

    function saveSkin(skin) {
      try {
        window.localStorage.setItem(SKIN_STORAGE_KEY, skin);
      } catch (error) {}
    }

    function Corgi({ side, src, shadeSrc, dims, race }) {
      const bodyStyle = { width: dims[0] + 'px', height: dims[1] + 'px' };
      return h('div', { className: 'corgi-pet corgi-pet--' + side },
        h('div', { className: 'corgi-pet__sway' },
          h('div', { className: 'corgi-pet__hop' },
            h('div', { className: 'corgi-pet__body', style: bodyStyle },
              h('img', {
                className: 'corgi-pet__photo', src, alt: '', draggable: false,
              }),
              h('img', {
                className: 'corgi-pet__shade', src: shadeSrc, alt: '', draggable: false,
                'aria-hidden': true,
              }),
              race ? h('div', {
                className: 'corgi-pet__race',
                style: {
                  backgroundImage: 'url(' + race.sheet + ')',
                  backgroundSize: race.sheetSize[0] + 'px ' + race.sheetSize[1] + 'px',
                  width: race.dims[0] + 'px',
                  height: race.dims[1] + 'px',
                  left: '50%',
                  bottom: 0,
                  transform: 'translateX(-50%)',
                  '--race-sheet-span': -(race.frames * race.dims[0]) + 'px',
                },
              }) : null,
            ),
          ),
        ),
        h('span', { className: 'corgi-pet__shadow', 'aria-hidden': true }),
      );
    }

    function CorgiPets() {
      const [phase, setPhase] = React.useState(PET_PHASE.STATIC);
      const [reducedMotion, setReducedMotion] = React.useState(prefersReducedMotion);
      const [position, setPosition] = React.useState(null);
      const [dragging, setDragging] = React.useState(false);
      const [skin, setSkin] = React.useState(readSavedSkin);
      const [smileUntil, setSmileUntil] = React.useState(0);
      const rootRef = React.useRef(null);
      const controllerRef = React.useRef(null);
      const skinRef = React.useRef(null);
      const lastClickRef = React.useRef(0);
      const smileTimerRef = React.useRef(0);
      const swayRef = React.useRef({ running: false, raf: 0, t: 0, amp: 0, target: 0, last: 0 });
      const dragRef = React.useRef(null);

      if (skinRef.current === null) skinRef.current = skin;

      const cycleSkin = () => {
        const next = nextSkin(skinRef.current);
        skinRef.current = next;
        setSkin(next);
        saveSkin(next);
      };

      const showSmile = () => {
        if (smileTimerRef.current) window.clearTimeout(smileTimerRef.current);
        setSmileUntil(Date.now() + PET_TIMING.smileMs);
        smileTimerRef.current = window.setTimeout(() => {
          smileTimerRef.current = 0;
          setSmileUntil(0);
        }, PET_TIMING.smileMs);
      };

      React.useEffect(() => {
        const controller = createPetController({
          onPhaseChange(next) { setPhase(next); },
        });
        controllerRef.current = controller;

        const onKeyDown = () => controller.noteActivity();
        const onInput = (event) => {
          if (isEditableTarget(event.target)) controller.noteTyping();
          else controller.noteActivity();
        };
        const onComposition = (event) => {
          if (isEditableTarget(event.target)) controller.noteTyping();
        };
        const onPointer = () => controller.noteActivity();
        const onWheel = () => controller.noteActivity();
        const onVisibility = () => {
          if (document.visibilityState === 'visible') controller.sync();
        };

        document.addEventListener('keydown', onKeyDown, true);
        document.addEventListener('input', onInput, true);
        document.addEventListener('compositionupdate', onComposition, true);
        document.addEventListener('pointerdown', onPointer, true);
        document.addEventListener('wheel', onWheel, { capture: true, passive: true });
        document.addEventListener('visibilitychange', onVisibility);
        controller.start();

        return () => {
          document.removeEventListener('keydown', onKeyDown, true);
          document.removeEventListener('input', onInput, true);
          document.removeEventListener('compositionupdate', onComposition, true);
          document.removeEventListener('pointerdown', onPointer, true);
          document.removeEventListener('wheel', onWheel, true);
          document.removeEventListener('visibilitychange', onVisibility);
          controller.dispose();
          controllerRef.current = null;
        };
      }, []);

      React.useEffect(() => {
        if (typeof window.matchMedia !== 'function') return undefined;
        const query = window.matchMedia(REDUCED_MOTION_QUERY);
        const update = () => setReducedMotion(query.matches);
        update();
        if (typeof query.addEventListener === 'function') query.addEventListener('change', update);
        else if (typeof query.addListener === 'function') query.addListener(update);
        return () => {
          if (typeof query.removeEventListener === 'function') query.removeEventListener('change', update);
          else if (typeof query.removeListener === 'function') query.removeListener(update);
        };
      }, []);

      React.useEffect(() => {
        const root = rootRef.current;
        if (!root) return undefined;
        const saved = readSavedPosition();
        if (saved) setPosition(clampPosition(saved.x, saved.y, root));
        const onResize = () => setPosition((previous) => (
          previous ? clampPosition(previous.x, previous.y, root) : previous
        ));
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
      }, []);

      const onPointerDown = (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        const root = rootRef.current;
        if (!root) return;
        const rect = root.getBoundingClientRect();
        dragRef.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          originX: rect.left,
          originY: rect.top,
          lastX: rect.left,
          lastY: rect.top,
          moved: false,
        };
        try { root.setPointerCapture(event.pointerId); } catch (error) {}
        setDragging(true);
        event.preventDefault();
      };

      const onPointerMove = (event) => {
        const drag = dragRef.current;
        const root = rootRef.current;
        if (!drag || !root || drag.pointerId !== event.pointerId) return;
        const dx = event.clientX - drag.startX;
        const dy = event.clientY - drag.startY;
        if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
        drag.moved = true;
        const next = clampPosition(drag.originX + dx, drag.originY + dy, root);
        drag.lastX = next.x;
        drag.lastY = next.y;
        setPosition(next);
      };

      const finishDrag = (event, persist) => {
        const drag = dragRef.current;
        if (!drag || (event && drag.pointerId !== event.pointerId)) return;
        dragRef.current = null;
        const root = rootRef.current;
        if (root) {
          try {
            if (root.hasPointerCapture && root.hasPointerCapture(drag.pointerId)) {
              root.releasePointerCapture(drag.pointerId);
            }
          } catch (error) {}
        }
        if (drag.moved) {
          if (persist) savePosition({ x: drag.lastX, y: drag.lastY });
        } else if (event && event.type === 'pointerup') {
          // A click without movement: smile on a single click, cycle the
          // outfit when a second click follows within 350ms (double-click).
          const now = performance.now();
          if (now - lastClickRef.current < 350) {
            lastClickRef.current = 0;
            if (smileTimerRef.current) { window.clearTimeout(smileTimerRef.current); smileTimerRef.current = 0; }
            setSmileUntil(0);
            cycleSkin();
          } else {
            lastClickRef.current = now;
            showSmile();
          }
        }
        setDragging(false);
      };

      const onLostPointerCapture = () => {
        if (dragRef.current) {
          dragRef.current = null;
          setDragging(false);
        }
      };

      React.useEffect(() => {
        const root = rootRef.current;
        if (!root) return;
        const sway = swayRef.current;
        const reduced = reducedMotion;

        const resetSway = () => {
          sway.running = false;
          sway.amp = 0;
          sway.t = 0;
          sway.raf = 0;
          root.style.setProperty('--corgi-sway-left', '0deg');
          root.style.setProperty('--corgi-sway-right', '0deg');
        };
        const stopAnimationFrame = () => {
          if (sway.raf) cancelAnimationFrame(sway.raf);
          sway.raf = 0;
        };

        // The kart-racing sheet carries the typing animation; the sway loop is
        // only the fallback for environments where the sheet did not load.
        sway.target = phase === PET_PHASE.TYPING && !reduced && !raceAvailable ? 1 : 0;

        if (phase === PET_PHASE.SLEEPING || phase === PET_PHASE.WAKING) {
          stopAnimationFrame();
          resetSway();
          return;
        }
        if (reduced) {
          stopAnimationFrame();
          resetSway();
          return;
        }
        if (sway.running || sway.target === 0) return;

        sway.running = true;
        sway.last = performance.now();
        const step = (now) => {
          if (!sway.running) return;
          const dt = Math.min(0.05, Math.max(0, (now - sway.last) / 1000));
          sway.last = now;
          sway.t += dt;
          sway.amp += (sway.target - sway.amp) * (1 - Math.exp(-dt * 8.5));

          if (sway.target === 0 && sway.amp < 0.012) {
            resetSway();
            return;
          }

          // A gentle left/right rock that pivots around the paws. The two dogs
          // share the beat with slightly different amplitudes.
          const angle = Math.sin(sway.t * 8.6) * sway.amp * 4.4;
          root.style.setProperty('--corgi-sway-left', (angle * 1.08).toFixed(3) + 'deg');
          root.style.setProperty('--corgi-sway-right', (angle * 0.88).toFixed(3) + 'deg');
          sway.raf = requestAnimationFrame(step);
        };
        sway.raf = requestAnimationFrame(step);

        return () => {
          // The effect can re-run on phase changes; keep the loop alive when it
          // is only switching target, and cancel only on unmount/cleanup below.
        };
      }, [phase, reducedMotion]);

      React.useEffect(() => () => {
        const sway = swayRef.current;
        sway.running = false;
        if (sway.raf) cancelAnimationFrame(sway.raf);
        sway.raf = 0;
      }, []);

      const smileActive = smileUntil > 0;
      const racing = phase === PET_PHASE.TYPING && !reducedMotion;
      const variant = smileActive ? 'smile' : (skin === 'newyear' ? 'newyear' : skin === 'racing' ? 'racing' : 'original');
      const bodyDims = (side) => {
        if (racing) {
          const race = RACE_DIMS[side];
          return [race[0] / 2, race[1] / 2];
        }
        const d = DOG_DIMS[side][variant];
        return [d[0] / 2, d[1] / 2];
      };
      const photoFor = (side) => {
        const pool = side === 'left'
          ? { original: DOG_LEFT, smile: DOG_LEFT_SMILE, newyear: DOG_LEFT_SKIN1, racing: DOG_LEFT_SKIN2 }
          : { original: DOG_RIGHT, smile: DOG_RIGHT_SMILE, newyear: DOG_RIGHT_SKIN1, racing: DOG_RIGHT_SKIN2 };
        return pool[variant] || pool.original;
      };
      const raceFor = (side) => {
        const sheet = side === 'left' ? RACE_LEFT_SHEET : RACE_RIGHT_SHEET;
        if (!sheet) return null;
        const dims = RACE_DIMS[side];
        return {
          sheet,
          sheetSize: [dims[0] * RACE_FRAMES, dims[1]],
          dims: [dims[0] / 2, dims[1] / 2],
          frames: RACE_FRAMES,
        };
      };

      return h('div', {
        ref: rootRef,
        className: 'corgi-pets',
        'data-corgi-pets': 'desk-pets',
        'data-phase': phase,
        'data-dragging': dragging ? 'true' : 'false',
        'aria-hidden': true,
        style: position ? {
          left: 0,
          top: 0,
          right: 'auto',
          bottom: 'auto',
          transform: 'translate3d(' + position.x + 'px, ' + position.y + 'px, 0)',
        } : undefined,
        onPointerDown,
        onPointerMove,
        onPointerUp: (event) => finishDrag(event, true),
        onPointerCancel: (event) => finishDrag(event, true),
        onLostPointerCapture,
      },
        h('style', null, CSS),
        h('div', { className: 'corgi-pet-bubble', 'aria-hidden': true }, '汪汪汪~'),
        h(Corgi, {
          side: 'left',
          src: photoFor('left'),
          shadeSrc: DOG_LEFT_SLEEP,
          dims: bodyDims('left'),
          race: racing ? raceFor('left') : null,
        }),
        h(Corgi, {
          side: 'right',
          src: photoFor('right'),
          shadeSrc: DOG_RIGHT_SLEEP,
          dims: bodyDims('right'),
          race: racing ? raceFor('right') : null,
        }),
      );
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'corgi-desk-pets',
          order: 30,
          label: 'Corgi desk pets',
        }, CorgiPets));
      },
    };
  },
});
