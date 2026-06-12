export type BarrelKind = "regular" | "golden";

export type BarrelData = {
  id: string;
  kind: BarrelKind;
  /** Position on the ship deck, in ship-local coordinates. */
  position: [number, number, number];
  rotationY: number;
};

export const PACK_INFO: Record<
  BarrelKind,
  { packType: string; price: number; label: string }
> = {
  regular: { packType: "pokemon_50", price: 50, label: "Elite Pack" },
  golden: { packType: "pokemon_250", price: 250, label: "Legendary Pack" },
};

/**
 * Deck zones where barrels are allowed to spawn (ship-local XZ rectangles).
 * The main deck sits between the forecastle and the quarterdeck.
 */
const DECK_ZONES: Array<{
  xMin: number;
  xMax: number;
  zMin: number;
  zMax: number;
  y: number;
}> = [
  // main deck
  { xMin: -2.6, xMax: 2.4, zMin: -1.45, zMax: 1.45, y: 1.62 },
  // quarterdeck (raised, aft)
  { xMin: -5.1, xMax: -3.6, zMin: -1.1, zMax: 1.1, y: 2.52 },
];

const MIN_BARREL_SPACING = 1.05;

function randBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function randomPointInZones(): [number, number, number] {
  // Weight zones by area so the main deck gets most of the barrels
  const areas = DECK_ZONES.map(
    (z) => (z.xMax - z.xMin) * (z.zMax - z.zMin)
  );
  const total = areas.reduce((a, b) => a + b, 0);
  let pick = Math.random() * total;
  let zone = DECK_ZONES[0];
  for (let i = 0; i < DECK_ZONES.length; i++) {
    pick -= areas[i];
    if (pick <= 0) {
      zone = DECK_ZONES[i];
      break;
    }
  }
  return [
    randBetween(zone.xMin, zone.xMax),
    zone.y,
    randBetween(zone.zMin, zone.zMax),
  ];
}

function farEnough(
  pos: [number, number, number],
  others: BarrelData[]
): boolean {
  return others.every((b) => {
    const dx = b.position[0] - pos[0];
    const dz = b.position[2] - pos[2];
    return Math.hypot(dx, dz) >= MIN_BARREL_SPACING;
  });
}

let barrelCounter = 0;

export function spawnBarrel(
  kind: BarrelKind,
  existing: BarrelData[]
): BarrelData {
  let position = randomPointInZones();
  for (let attempt = 0; attempt < 40; attempt++) {
    if (farEnough(position, existing)) break;
    position = randomPointInZones();
  }
  barrelCounter += 1;
  return {
    id: `barrel-${barrelCounter}-${Math.random().toString(36).slice(2, 8)}`,
    kind,
    position,
    rotationY: Math.random() * Math.PI * 2,
  };
}

/** Random load-out: a deck full of regular barrels plus one golden barrel. */
export function generateInitialBarrels(): BarrelData[] {
  const barrels: BarrelData[] = [];
  const regularCount = 6 + Math.floor(Math.random() * 3); // 6-8
  for (let i = 0; i < regularCount; i++) {
    barrels.push(spawnBarrel("regular", barrels));
  }
  barrels.push(spawnBarrel("golden", barrels));
  return barrels;
}
