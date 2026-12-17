import { facing, shortestTurn } from './geo.ts';

export const MIN_ZOOM = 1;
export const MAX_ZOOM = 6;
/** Size of the flat map in scene units. */
export const FLAT = { width: 10, height: 5 };
export const RADIUS = 2.6;

const HALF_TAN = Math.tan((50 * Math.PI) / 360);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** How the visitor holds the globe or the map. Changed by gestures, read on every frame. */
export function createControls() {
  let speed = { yaw: 0, pitch: 0 };
  let held = false;
  let goal: { yaw: number; pitch: number; x: number; y: number } | undefined;

  const controls = {
    yaw: 0,
    pitch: 0,
    zoom: MIN_ZOOM,
    /** Centre of the view on the flat map. */
    x: 0,
    y: 0,
    flat: false,
    /** Buttons drawn over the events, placed by the scene. */
    markers: new Map<number, HTMLButtonElement>(),

    /** Chooses between the globe and the flat map. */
    show(flat: boolean) {
      controls.flat = flat;
    },
    /** Where the camera stands, relative to the centre of the scene. */
    camera(aspect: number) {
      if (controls.flat) {
        const whole = Math.max((FLAT.height / 2) * 1.3, (FLAT.width / 2) * 1.08 / aspect) / HALF_TAN;
        return { distance: whole / controls.zoom, x: controls.x, y: controls.y };
      }
      const whole = (RADIUS * 1.35) / (HALF_TAN * Math.min(1, aspect));
      return { distance: RADIUS + (whole - RADIUS) / controls.zoom, x: 0, y: 0 };
    },
    zoomBy(factor: number) {
      controls.zoom = clamp(controls.zoom * factor, MIN_ZOOM, MAX_ZOOM);
      controls.pan(0, 0);
    },
    /** Moves the flat map, never past its edges. */
    pan(dx: number, dy: number) {
      const spare = 1 - 1 / controls.zoom;
      controls.x = clamp(controls.x + dx, (-FLAT.width / 2) * spare, (FLAT.width / 2) * spare) || 0;
      controls.y = clamp(controls.y + dy, (-FLAT.height / 2) * spare, (FLAT.height / 2) * spare) || 0;
    },
    drag(dx: number, dy: number) {
      held = true;
      goal = undefined;
      if (controls.flat) {
        controls.pan((-dx * 0.012) / controls.zoom, (dy * 0.012) / controls.zoom);
        return;
      }
      speed = { yaw: (dx * 0.006) / controls.zoom, pitch: (dy * 0.005) / controls.zoom };
      controls.yaw += speed.yaw;
      controls.pitch = clamp(controls.pitch + speed.pitch, -1.45, 1.45);
    },
    release() {
      held = false;
    },
    /** Turns the globe and moves the map towards a place. */
    aim(lat: number, lon: number) {
      const rotation = facing(lat, lon);
      speed = { yaw: 0, pitch: 0 };
      goal = {
        yaw: shortestTurn(controls.yaw, rotation.yaw),
        pitch: rotation.pitch,
        x: (lon / 180) * (FLAT.width / 2),
        y: (lat / 90) * (FLAT.height / 2),
      };
    },
    step(delta: number, still: boolean) {
      if (goal) {
        const k = still ? 1 : 1 - Math.exp(-delta * 4);
        controls.yaw += (goal.yaw - controls.yaw) * k;
        controls.pitch += (goal.pitch - controls.pitch) * k;
        const [x, y] = [controls.x, controls.y];
        controls.pan((goal.x - x) * k, (goal.y - y) * k);
        if (k === 1 || Math.abs(goal.yaw - controls.yaw) + Math.abs(goal.pitch - controls.pitch) < 1e-4) goal = undefined;
        return;
      }
      if (held || still || controls.flat) return;
      // Inertia: keeps the speed of the last movement and loses it gradually.
      const fade = Math.exp(-delta * 3);
      speed = { yaw: speed.yaw * fade, pitch: speed.pitch * fade };
      controls.yaw += speed.yaw * delta * 60;
      controls.pitch = clamp(controls.pitch + speed.pitch * delta * 60, -1.45, 1.45);
    },
  };
  return controls;
}

export type GlobeControls = ReturnType<typeof createControls>;
