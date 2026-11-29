// Search map: the further out you zoom, the smaller the pins get, so they don't pile up.
// Past a limit no pins are drawn at all. Only pins on screen are drawn (plus a small edge
// margin so panning doesn't pop), and at most one pin per patch of screen (see thinPins),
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

// How big one pin is, as a share of the visible map's height (a phone map is ~700 px tall):
// a full pin with its name ~80 px, an icon ~40 px, a dot ~18 px. One pin per cell this size.
const CELL_SHARE: Record<PinSize, number> = { large: 1 / 9, medium: 1 / 18, dot: 1 / 40 };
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
  badgeCount?: number;
};

// Better places first: ones that fit the user (not faded), then more "fits you" badges.
function pinRank(a: ThinnablePin, b: ThinnablePin): number {
  const faded = Number(a.faded ?? false) - Number(b.faded ?? false);
  if (faded !== 0) return faded;
  const badges = (b.badgeCount ?? 0) - (a.badgeCount ?? 0);
  if (badges !== 0) return badges;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; // stable, so pins don't swap while panning
}

// Keep at most one pin per cell of a grid sized to the pin, so none overlap. Zoom in and
// the cells get smaller in the real world, so the hidden pins appear.
export function thinPins<T extends ThinnablePin>(pins: T[], region: MapRegion, size: PinSize): T[] {
  const cellLat = region.latitudeDelta * CELL_SHARE[size];
  const cellLng = region.longitudeDelta * CELL_SHARE[size];
  const taken = new Set<string>();
  const kept: T[] = [];
  for (const pin of [...pins].sort(pinRank)) {
    // cells are fixed to the map (not the screen), so a pin stays put while you pan
    const cell = `${Math.floor(pin.latitude / cellLat)}:${Math.floor(pin.longitude / cellLng)}`;
    if (taken.has(cell)) continue;
    taken.add(cell);
    kept.push(pin);
  }
  return kept;
}

export function pinsInView<T extends ThinnablePin>(pins: T[], region: MapRegion): T[] {
  const size = pinSizeFor(region);
  if (!size) return [];
  const halfLat = (region.latitudeDelta / 2) * (1 + EDGE_MARGIN * 2);
  const halfLng = (region.longitudeDelta / 2) * (1 + EDGE_MARGIN * 2);
  const onScreen = pins.filter(
    (pin) =>
      Math.abs(pin.latitude - region.latitude) <= halfLat &&
      Math.abs(pin.longitude - region.longitude) <= halfLng,
  );
  return thinPins(onScreen, region, size);
}
