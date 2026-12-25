import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { HouseType } from "@/content/site";
import type { Materials } from "./materials";

let paneId = 0;
type Mat = keyof Materials;
type Bag = Partial<Record<Mat, THREE.BufferGeometry[]>>;

const add = (bag: Bag, m: Mat, g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  (bag[m] ??= []).push(n);
};

const box = (bag: Bag, m: Mat, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  if (m === "glass") { // whole-number uv offset gives each window its own id for lighting
    const uv = g.attributes.uv; paneId++;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.999 + paneId);
  }
  g.translate(x, y, z);
  add(bag, m, g);
};

const cyl = (bag: Bag, m: Mat, r0: number, r1: number, h: number, x: number, y: number, z: number, seg = 10) => {
  const g = new THREE.CylinderGeometry(r0, r1, h, seg);
  g.translate(x, y, z);
  add(bag, m, g);
};

type P3 = [number, number, number];
/** Four-point roof plane with uv measured in metres along the eave and up the slope. */
function plane(bag: Bag, a: P3, b: P3, c: P3, d: P3) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), C = new THREE.Vector3(...c), D = new THREE.Vector3(...d);
  const along = B.clone().sub(A).normalize();
  const n = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
  const up = n.clone().cross(along);
  const uv = (p: THREE.Vector3) => { const q = p.clone().sub(A); return [q.dot(along) + 40, q.dot(up)]; };
  const pts = [A, B, C, A, C, D];
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pts.flatMap((p) => p.toArray()), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(pts.flatMap(() => n.toArray()), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(pts.flatMap(uv), 2));
  add(bag, "tile", g);
}

function ringRoof(bag: Bag, cx: number, cz: number, o: [number, number], r: [number, number], i: [number, number], yo: number, yr: number, yi: number) {
  const q = (h: [number, number], y: number): P3[] => [
    [cx - h[0], y, cz + h[1]], [cx + h[0], y, cz + h[1]], [cx + h[0], y, cz - h[1]], [cx - h[0], y, cz - h[1]],
  ];
  const O = q(o, yo), R = q(r, yr), I = q(i, yi);
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4;
    plane(bag, O[k], O[n], R[n], R[k]);
    plane(bag, I[n], I[k], R[k], R[n]);
  }
  // Ridge caps and eave boards
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4, horizontal = k % 2 === 0;
    for (const [ring, m, t] of [[R, "tile", 0.26], [O, "wood", 0.16], [I, "wood", 0.13]] as [P3[], Mat, number][]) {
      const a = ring[k], b = ring[n], len = Math.abs(horizontal ? b[0] - a[0] : b[2] - a[2]) + t;
      box(bag, m, horizontal ? len : t, t, horizontal ? t : len, (a[0] + b[0]) / 2, a[1] + (m === "tile" ? 0.04 : -0.07), (a[2] + b[2]) / 2);
    }
  }
}

function hipRoof(bag: Bag, cx: number, cz: number, hw: number, hd: number, ridge: number, y0: number, y1: number) {
  const a: P3 = [cx - hw, y0, cz + hd], b: P3 = [cx + hw, y0, cz + hd], c: P3 = [cx + hw, y0, cz - hd], d: P3 = [cx - hw, y0, cz - hd];
  const l: P3 = [cx - ridge, y1, cz], r: P3 = [cx + ridge, y1, cz];
  plane(bag, a, b, r, l); plane(bag, c, d, l, r); plane(bag, b, c, r, r); plane(bag, d, a, l, l);
  box(bag, "tile", ridge * 2 + 0.3, 0.26, 0.26, cx, y1 + 0.04, cz);
}

/** Wall made of piers and shuttered openings between two points. */
function wall(bag: Bag, x0: number, z0: number, x1: number, z1: number, h: number, m: Mat, bay = 2.7, y = 0) {
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const len = alongX ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  const n = Math.max(1, Math.round(len / bay)), step = len / n, open = 1.45, t = 0.34;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const put = (mm: Mat, w: number, hh: number, d: number, s: number, yy: number) =>
    alongX ? box(bag, mm, w, hh, d, cx + s, yy, cz) : box(bag, mm, d, hh, w, cx, yy, cz + s);
  put(m, len + t, h - 2.35, t, 0, y + 2.35 + (h - 2.35) / 2);
  for (let i = 0; i <= n; i++) {
    const w = i === 0 || i === n ? (step - open) / 2 + t / 2 : step - open;
    const s = i === 0 ? -len / 2 + w / 2 - t / 2 : i === n ? len / 2 - w / 2 + t / 2 : -len / 2 + i * step;
    put(m, w, 2.35, t, s, y + 1.175);
  }
  for (let i = 0; i < n; i++) {
    const s = -len / 2 + (i + 0.5) * step;
    const door = i % 3 === 1;
    if (!door) put(m, open, 0.62, t * 0.9, s, y + 0.31);
    put("glass", open - 0.12, door ? 2.2 : 1.62, 0.06, s, y + (door ? 1.15 : 1.5));
    put("wood", open + 0.04, 0.1, t + 0.06, s, y + 2.3);
    if (!door) put("wood", open + 0.04, 0.08, t + 0.1, s, y + 0.66);
    for (const e of [-1, 1]) put("wood", 0.09, 2.3, t + 0.04, s + e * (open / 2 - 0.03), y + 1.15);
  }
}

function court(bag: Bag, cx: number, cz: number, hw: number, hd: number, w: number, d: number, detail: boolean) {
  const y = 0.45, ow = w / 2, od = d / 2, arcade = 1.75;
  // Floors: polished oxide ring around a sunken stone court
  const ring = [
    [w, od - hd, 0, (od + hd) / 2], [w, od - hd, 0, -(od + hd) / 2],
    [ow - hw, hd * 2, (ow + hw) / 2, 0], [ow - hw, hd * 2, -(ow + hw) / 2, 0],
  ];
  for (const [bw, bd, bx, bz] of ring) box(bag, "oxide", bw, 0.08, bd, cx + bx, y + 0.02, cz + bz);
  box(bag, "stone", hw * 2, 0.1, hd * 2, cx, 0.1, cz);
  const kerb = 0.34;
  for (const s of [-1, 1]) {
    box(bag, "stone", hw * 2 + kerb, 0.42, kerb, cx, 0.3, cz + s * hd);
    box(bag, "stone", kerb, 0.42, hd * 2 + kerb, cx + s * hw, 0.3, cz);
  }
  // Pool
  const px = hw * 0.52, pz = hd * 0.52;
  const w0 = new THREE.PlaneGeometry(px * 2, pz * 2); w0.rotateX(-Math.PI / 2); w0.translate(cx, 0.3, cz); add(bag, "water", w0);
  for (const s of [-1, 1]) {
    box(bag, "stone", px * 2 + 0.3, 0.2, 0.18, cx, 0.24, cz + s * pz);
    box(bag, "stone", 0.18, 0.2, pz * 2 + 0.3, cx + s * px, 0.24, cz);
  }
  // Columns facing the court
  const cols: [number, number][] = [];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cols.push([sx * (hw + 0.28), sz * (hd + 0.28)]);
  for (const s of [-1, 1]) { cols.push([0, s * (hd + 0.28)], [s * (hw + 0.28), 0]); }
  for (const [x, z] of cols) {
    cyl(bag, "wood", 0.085, 0.11, 2.35, cx + x, y + 1.18, cz + z, 12);
    box(bag, "stone", 0.42, 0.24, 0.42, cx + x, y + 0.12, cz + z);
    box(bag, "wood", 0.36, 0.14, 0.36, cx + x, y + 2.32, cz + z);
  }
  for (const s of [-1, 1]) {
    box(bag, "wood", hw * 2 + 0.9, 0.18, 0.16, cx, y + 2.46, cz + s * (hd + 0.28));
    box(bag, "wood", 0.16, 0.18, hd * 2 + 0.9, cx + s * (hw + 0.28), y + 2.46, cz);
  }
  // Inner walls behind the arcade
  const iw = hw + arcade, id = hd + arcade;
  wall(bag, cx - iw, cz - id, cx + iw, cz - id, 2.9, "plaster", 2.6, y);
  wall(bag, cx - iw, cz - id, cx - iw, cz + id, 2.9, "plaster", 2.6, y);
  wall(bag, cx + iw, cz - id, cx + iw, cz + id, 2.9, "plaster", 2.6, y);
  if (!detail) return;
  // Hanging lamps, benches, table, rain chains
  for (const [x, z] of [[-hw - 1, -hd - 0.95], [hw + 1, -hd - 0.95], [-hw - 1, hd + 0.9], [hw + 1, hd + 0.9]]) {
    cyl(bag, "wood", 0.012, 0.012, 0.75, cx + x, y + 2.35, cz + z, 5);
    cyl(bag, "brass", 0.05, 0.17, 0.24, cx + x, y + 1.88, cz + z, 14);
  }
  for (const s of [-1, 1]) {
    box(bag, "wood", 0.5, 0.07, 2.1, cx + s * (hw + 1.15), y + 0.44, cz);
    for (const e of [-0.85, 0.85]) box(bag, "wood", 0.42, 0.42, 0.08, cx + s * (hw + 1.15), y + 0.21, cz + e);
    for (const t of [-1, 1]) cyl(bag, "wood", 0.022, 0.022, 2.4, cx + s * (hw - 0.28), 1.55, cz + t * (hd - 0.28), 6);
  }
  box(bag, "wood", 1.7, 0.06, 0.72, cx - 0.2, y + 0.42, cz - hd - 0.95);
  for (const a of [-0.7, 0.7]) box(bag, "wood", 0.08, 0.4, 0.6, cx - 0.2 + a, y + 0.2, cz - hd - 0.95);
  cyl(bag, "brass", 0.1, 0.06, 0.12, cx + 0.2, y + 0.51, cz - hd - 0.95, 14);
}

function module(bag: Bag, cx: number, w: number, d: number, hw: number, hd: number, detail: boolean, skip = 0) {
  const y = 0.45, ow = w / 2, od = d / 2, ver = 1.7;
  // Plinth, left open under the court
  const pw = w + ver * 2 + 0.2, pd = d + ver * 2 + 0.2;
  for (const s of [-1, 1]) {
    box(bag, "stone", pw, 0.9, pd / 2 - hd, cx, 0, s * (pd / 2 + hd) / 2);
    box(bag, "stone", pw / 2 - hw, 0.9, hd * 2, cx + s * (pw / 2 + hw) / 2, 0, 0);
  }
  court(bag, cx, 0, hw, hd, w, d, detail);
  if (skip !== -1) wall(bag, cx - ow, -od, cx - ow, od, 2.75, "laterite", 2.7, y);
  if (skip !== 1) wall(bag, cx + ow, -od, cx + ow, od, 2.75, "laterite", 2.7, y);
  wall(bag, cx - ow, -od, cx + ow, -od, 2.75, "laterite", 2.7, y);
  wall(bag, cx - ow, od, cx + ow, od, 2.75, "laterite", 2.7, y);
  // Outer verandah posts
  const vx = ow + ver - 0.35, vz = od + ver - 0.35, nx = Math.round((vx * 2) / 2.6), nz = Math.round((vz * 2) / 2.6);
  const post = (x: number, z: number) => {
    cyl(bag, "wood", 0.085, 0.11, 2.2, cx + x, y + 1.1, z, 9);
    box(bag, "stone", 0.34, 0.2, 0.34, cx + x, y + 0.1, z);
  };
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) post(-vx + (i / nx) * vx * 2, s * vz);
  for (let i = 1; i < nz; i++) for (const s of [-1, 1]) if (s !== skip) post(s * vx, -vz + (i / nz) * vz * 2);
  for (const s of [-1, 1]) {
    box(bag, "wood", vx * 2 + 0.3, 0.16, 0.14, cx, y + 2.22, s * vz);
    if (s !== skip) box(bag, "wood", 0.14, 0.16, vz * 2 + 0.3, cx + s * vx, y + 2.22, 0);
  }
  // Steps down to the tea
  for (let i = 0; i < 3; i++) box(bag, "stone", 2.4, 0.16, 0.36, cx, 0.32 - i * 0.16, od + ver + 0.28 + i * 0.34);

  const eave: [number, number] = [ow + ver + 0.35, od + ver + 0.35];
  const ridge: [number, number] = [(ow + hw) / 2 + 0.35, (od + hd) / 2 + 0.35];
  ringRoof(bag, cx, 0, eave, ridge, [hw - 0.35, hd - 0.35], 2.62, 5.25, 2.95);
}

function build(type: HouseType): Bag {
  const bag: Bag = {};
  if (type === "two-court") {
    module(bag, -5.6, 11.2, 13, 2.5, 2.5, true, 1);
    module(bag, 6.1, 10, 11.4, 2.05, 2.4, true, -1);
  } else {
    module(bag, 0, 14.4, 13, 2.5, 2.5, true);
  }
  if (type === "ridge") {
    // Upper room, set over the back range
    const y = 3.55, x = -3.2, z = -4.3;
    box(bag, "wood", 7, 0.22, 4.4, x, y, z);
    wall(bag, x - 3.2, z - 1.9, x + 3.2, z - 1.9, 2.6, "plaster", 2.1, y);
    wall(bag, x - 3.2, z + 1.9, x + 3.2, z + 1.9, 2.6, "plaster", 2.1, y);
    wall(bag, x - 3.2, z - 1.9, x - 3.2, z + 1.9, 2.6, "plaster", 2.1, y);
    wall(bag, x + 3.2, z - 1.9, x + 3.2, z + 1.9, 2.6, "plaster", 2.1, y);
    hipRoof(bag, x, z, 4.5, 3.2, 1.5, y + 2.4, y + 4.5);
  }
  return bag;
}

export function houseMeshes(type: HouseType, matrices: THREE.Matrix4[], mats: Materials) {
  const bag = build(type);
  return (Object.keys(bag) as Mat[]).map((m) => {
    const g = mergeGeometries(bag[m]!)!;
    bag[m]!.forEach((x) => x.dispose());
    const mesh = new THREE.InstancedMesh(g, mats[m], matrices.length);
    matrices.forEach((mx, i) => mesh.setMatrixAt(i, mx));
    mesh.castShadow = m !== "water" && m !== "oxide" && m !== "glass";
    mesh.receiveShadow = m !== "brass";
    mesh.computeBoundingSphere();
    return mesh;
  });
}
