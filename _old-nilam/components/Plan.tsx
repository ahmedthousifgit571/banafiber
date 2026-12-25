import type { HouseType } from "@/content/site";

/** Floor plans, drawn in decimetres. Strokes draw in when a parent gets data-drawn. */
type Room = [number, number, number, number, string];
const SETS: Record<HouseType, { w: number; h: number; courts: [number, number, number, number][]; rooms: Room[] }> = {
  "one-court": { w: 144, h: 130, courts: [[47, 40, 50, 50]], rooms: [[0, 0, 47, 40, "Kitchen"], [47, 0, 50, 40, "Dining"], [97, 0, 47, 40, "Bedroom"], [0, 40, 29, 50, "Store"], [115, 40, 29, 50, "Bath"], [0, 90, 47, 40, "Study"], [47, 90, 50, 40, "Living"], [97, 90, 47, 40, "Bedroom"]] },
  "two-court": { w: 212, h: 130, courts: [[31, 40, 50, 50], [139, 41, 41, 48]], rooms: [[0, 0, 56, 40, "Bedroom"], [56, 0, 56, 40, "Kitchen"], [112, 0, 50, 41, "Dining"], [162, 0, 50, 41, "Guest"], [0, 90, 56, 40, "Bedroom"], [56, 90, 56, 40, "Living"], [112, 89, 50, 41, "Study"], [162, 89, 50, 41, "Guest"]] },
  ridge: { w: 144, h: 130, courts: [[47, 40, 50, 50]], rooms: [[0, 0, 70, 40, "Upper room over"], [70, 0, 74, 40, "Kitchen"], [0, 40, 29, 50, "Stair"], [115, 40, 29, 50, "Bath"], [0, 90, 47, 40, "Bedroom"], [47, 90, 50, 40, "Living"], [97, 90, 47, 40, "Bedroom"]] },
};

export function Plan({ type, title }: { type: HouseType; title: string }) {
  const { w, h, courts, rooms } = SETS[type], v = 17;
  return (
    <svg className="plan" viewBox={`${-v - 6} ${-v - 6} ${w + v * 2 + 12} ${h + v * 2 + 12}`} role="img" aria-label={`Floor plan of the ${title.toLowerCase()}`}>
      <rect pathLength={1} className="p-eave" x={-v} y={-v} width={w + v * 2} height={h + v * 2} />
      {rooms.map(([x, y, a, b, n], i) => (
        <g key={n + i} style={{ ["--i" as string]: i }}>
          <rect pathLength={1} className="p-room" x={x} y={y} width={a} height={b} />
          <text x={x + a / 2} y={y + b / 2 + 1.8} textAnchor="middle">{n}</text>
        </g>
      ))}
      <rect pathLength={1} className="p-wall" width={w} height={h} />
      {courts.map(([x, y, a, b], i) => (
        <g key={i}>
          <rect pathLength={1} className="p-court" x={x} y={y} width={a} height={b} />
          <rect pathLength={1} className="p-pool" x={x + a * 0.24} y={y + b * 0.24} width={a * 0.52} height={b * 0.52} />
        </g>
      ))}
      <path pathLength={1} className="p-door" d={`M${w / 2 - 7} ${h}h14`} />
    </svg>
  );
}
