// Search map: the further out you zoom, the smaller the pins get, so they don't pile up.
// Past a limit no pins are drawn at all. Only pins on screen are drawn (plus a small edge
// margin so panning doesn't pop), and pins that would touch on screen are thinned out (see thinPins),
// so pins never sit on top of each other.

export type MapRegion = {
  latitude: number;
  longitude: number;
  latitudeDelta: number; // height of the visible map, in degrees (0.01° ≈ 1.1 km)
  longitudeDelta: number;
};

// large = icon + count + name, medium = icon only, dot = small coloured dot
export type PinSize = 'large' | 'medium' | 'dot';

// The map opens at OPENING_LATITUDE_DELTA (about 550 m tall), which is the medium size.
export const MAX_LARGE_LATITUDE_DELTA = 0.003; // about 330 m tall
export const MAX_MEDIUM_LATITUDE_DELTA = 0.006; // about 650 m
export const MAX_PIN_LATITUDE_DELTA = 0.012; // about 1.3 km; further out, no pins
export const OPENING_LATITUDE_DELTA = 0.005;

// How much screen room each pin needs, in px: width x height, plus a small gap
// (sizes from restaurant-pin.tsx: a full pin is the 40 px circle with its name below,
// up to 96 px wide; an icon is the 28 px circle; a dot is the 12 px circle).
const GAP_PX = 4;
const PIN_BOX_PX: Record<PinSize, { width: number; height: number }> = {
  large: { width: 96, height: 66 },
  medium: { width: 36, height: 36 },
  dot: { width: 20, height: 20 },
};
// Used until the map has measured itself (a phone map is about 700 px tall).
export const DEFAULT_MAP_HEIGHT_PX = 700;
const EDGE_MARGIN = 0.1; // keep pins up to 10% of the view outside each edge

export function pinSizeFor(region: MapRegion): PinSize | null {
  if (region.latitudeDelta <= MAX_LARGE_LATITUDE_DELTA) return 'large';
  if (region.latitudeDelta <= MAX_MEDIUM_LATITUDE_DELTA) return 'medium';
  if (region.latitudeDelta <= MAX_PIN_LATITUDE_DELTA) return 'dot';
  return null;
}

export function zoomedInEnough(region: MapRegion): boolean {
  return pinSizeFor(region) !== null;
}

type ThinnablePin = {
  id: string;
  latitude: number;
  longitude: number;
  faded?: boolean;
  safeCount?: number | null; // #137: dishes Safe for this user (null = menu not known)
};

// Better places first: ones that fit the user (not faded), then more dishes Safe for the user (#137), then a known menu over an unknown one.
function pinRank(a: ThinnablePin, b: ThinnablePin): number {
  const faded = Number(a.faded ?? false) - Number(b.faded ?? false);
  if (faded !== 0) return faded;
  const safe = (b.safeCount ?? -1) - (a.safeCount ?? -1);
  if (safe !== 0) return safe;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; // stable, so pins don't swap while panning
}

// How far apart (in degrees) two pins must be so their boxes don't touch on screen.
// One degree of longitude looks cos(latitude) times as wide as one degree of latitude.
function pinSpacing(region: MapRegion, size: PinSize, mapHeightPx: number) {
  const degreesPerPx = region.latitudeDelta / mapHeightPx;
  const box = PIN_BOX_PX[size];
  return {
    lat: (box.height + GAP_PX) * degreesPerPx,
    lng: ((box.width + GAP_PX) * degreesPerPx) / Math.cos((region.latitude * Math.PI) / 180),
  };
}

// Keep a pin only if no better pin already kept is close enough to touch it, so none
// overlap. Kept pins are filed in a grid one pin-box big, so only the 3x3 cells around
// a pin need checking. Zoom in and the boxes cover less ground, so hidden pins appear.
export function thinPins<T extends ThinnablePin>(
  pins: T[],
  region: MapRegion,
  size: PinSize,
  mapHeightPx: number = DEFAULT_MAP_HEIGHT_PX,
): T[] {
  const spacing = pinSpacing(region, size, mapHeightPx);
  const grid = new Map<string, T[]>();
  const kept: T[] = [];
  for (const pin of [...pins].sort(pinRank)) {
    // the grid is fixed to the map (not the screen), so a pin stays put while you pan
    const row = Math.floor(pin.latitude / spacing.lat);
    const col = Math.floor(pin.longitude / spacing.lng);
    let touches = false;
    for (let dr = -1; dr <= 1 && !touches; dr++) {
      for (let dc = -1; dc <= 1 && !touches; dc++) {
        touches = (grid.get(`${row + dr}:${col + dc}`) ?? []).some(
          (other) =>
            Math.abs(other.latitude - pin.latitude) < spacing.lat &&
            Math.abs(other.longitude - pin.longitude) < spacing.lng,
        );
      }
    }
    if (touches) continue;
    const key = `${row}:${col}`;
    grid.set(key, [...(grid.get(key) ?? []), pin]);
    kept.push(pin);
  }
  return kept;
}

export function pinsInView<T extends ThinnablePin>(
  pins: T[],
  region: MapRegion,
  mapHeightPx: number = DEFAULT_MAP_HEIGHT_PX,
): T[] {
  const size = pinSizeFor(region);
  if (!size) return [];
  const halfLat = (region.latitudeDelta / 2) * (1 + EDGE_MARGIN * 2);
  const halfLng = (region.longitudeDelta / 2) * (1 + EDGE_MARGIN * 2);
  const onScreen = pins.filter(
    (pin) =>
      Math.abs(pin.latitude - region.latitude) <= halfLat &&
      Math.abs(pin.longitude - region.longitude) <= halfLng,
  );
  return thinPins(onScreen, region, size, mapHeightPx);
}
