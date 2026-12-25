import type { Hillside } from "./scene/hillside";

/** One 3D scene, shared by the hero and the rain section. */
type Listener = (h: Hillside) => void;
let hill: Hillside | null = null;
const waiting = new Set<Listener>();
const views = new Set<string>();

export const stage = {
  get hill() { return hill; },
  set(h: Hillside | null) {
    hill = h;
    if (h) { waiting.forEach((f) => f(h)); if (views.size) h.start(); }
  },
  ready(fn: Listener) {
    waiting.add(fn);
    if (hill) fn(hill);
    return () => { waiting.delete(fn); };
  },
  /** The scene only draws while a section that shows it is on screen. */
  show(id: string, on: boolean) {
    if (on) views.add(id); else views.delete(id);
    if (!hill) return;
    if (views.size) hill.start(); else hill.stop();
  },
};
