import { gsap, reduced } from "./motion";

/**
 * Feeds -1 to 1 on each axis to a scene. Follows the mouse on computers.
 * On phones it follows the tilt of the device, or drifts gently where tilt is unavailable.
 */
export function watchTilt(set: (x: number, y: number) => void) {
  if (reduced()) return () => {};
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const f = (e: PointerEvent) => set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    addEventListener("pointermove", f, { passive: true });
    return () => removeEventListener("pointermove", f);
  }
  let live = false, bx: number | null = null, by = 0;
  const clamp = gsap.utils.clamp(-1, 1);
  const tilt = (e: DeviceOrientationEvent) => {
    if (e.beta === null || e.gamma === null) return;
    const side = Math.abs(screen.orientation?.angle ?? 0) % 180 === 90, x = side ? e.beta : e.gamma, y = side ? e.gamma : e.beta;
    if (bx === null) { bx = x; by = y; }
    bx += (x - bx) * 0.01; by += (y - by) * 0.01; // settle to however the phone is being held
    live = true; set(clamp((x - bx) / 16), clamp((by - y) / 16));
  };
  const drift = (t: number) => { if (!live) set(Math.sin(t * 0.45) * 0.7, Math.cos(t * 0.34) * 0.6); };
  addEventListener("deviceorientation", tilt); gsap.ticker.add(drift);
  return () => { removeEventListener("deviceorientation", tilt); gsap.ticker.remove(drift); };
}
