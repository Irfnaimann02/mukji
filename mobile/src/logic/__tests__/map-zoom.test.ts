import { describe, expect, test } from '@jest/globals';

import {
  MAX_LARGE_LATITUDE_DELTA,
  MAX_MEDIUM_LATITUDE_DELTA,
  MAX_PIN_LATITUDE_DELTA,
  OPENING_LATITUDE_DELTA,
  pinSizeFor,
  pinsInView,
  thinPins,
  zoomedInEnough,
} from '@/logic/map-zoom';

// A real phone map: about 400 x 700 px. Its width in longitude is wider than
// latitudeDelta * 400/700, because longitude degrees are narrower on screen (cos(latitude)).
const LAT = 37.2967;
const COS = Math.cos((LAT * Math.PI) / 180);
const region = (latitudeDelta: number) => ({
  latitude: LAT,
  longitude: 126.836,
  latitudeDelta,
  longitudeDelta: (latitudeDelta * (400 / 700)) / COS,
});
// screen px -> degrees at a 700 px tall map
const pxLat = (px: number, latitudeDelta: number) => (px * latitudeDelta) / 700;
const pxLng = (px: number, latitudeDelta: number) => pxLat(px, latitudeDelta) / COS;

const pin = (
  id: string,
  latitude: number,
  longitude: number,
  extra: { faded?: boolean; safeCount?: number | null } = {},
) => ({
  id,
  latitude,
  longitude,
  ...extra,
});

describe('search map zoom', () => {
  test('pins get smaller as you zoom out but remain available at every zoom level', () => {
    expect(pinSizeFor(region(MAX_LARGE_LATITUDE_DELTA))).toBe('large');
    expect(pinSizeFor(region(OPENING_LATITUDE_DELTA))).toBe('medium'); // the map opens with pins showing
    expect(pinSizeFor(region(MAX_MEDIUM_LATITUDE_DELTA))).toBe('medium');
    expect(pinSizeFor(region(0.01))).toBe('dot');
    expect(pinSizeFor(region(MAX_PIN_LATITUDE_DELTA))).toBe('dot');
    expect(pinSizeFor(region(0.02))).toBe('dot'); // wide view still shows restaurant dots
  });

  test('zoomed out: pins remain visible', () => {
    const pins = [pin('centre', 37.2967, 126.836)];
    expect(zoomedInEnough(region(MAX_PIN_LATITUDE_DELTA * 2))).toBe(true);
    expect(pinsInView(pins, region(MAX_PIN_LATITUDE_DELTA * 2))).toHaveLength(1);
  });

  test('zoomed in: only pins on screen (plus a small margin)', () => {
    const pins = [
      pin('centre', 37.2967, 126.836),
      pin('edge', 37.2967 + 0.00275, 126.836), // just past the top edge of a 0.005° view, inside the margin
      pin('far', 37.31, 126.836), // well off screen
    ];
    expect(
      pinsInView(pins, region(OPENING_LATITUDE_DELTA))
        .map((p) => p.id)
        .sort(),
    ).toEqual(['centre', 'edge']);
  });
});

describe('all in-view restaurants remain represented even when markers overlap', () => {
  // two restaurants 10 m apart: the same spot on screen unless zoomed right in
  const twins = [pin('a', 37.2967, 126.836), pin('b', 37.29679, 126.836)];

  test('two pins in the same spot: both are drawn', () => {
    expect(pinsInView(twins, region(OPENING_LATITUDE_DELTA))).toHaveLength(2);
  });

  test('zooming in far enough shows both', () => {
    expect(pinsInView(twins, region(0.0005))).toHaveLength(2);
  });

  test('a place that fits the user wins over a faded one, then more safe dishes win, then a known menu', () => {
    const view = region(OPENING_LATITUDE_DELTA);
    const faded = pin('faded', 37.2967, 126.836, { faded: true, safeCount: 5 });
    const fits = pin('fits', 37.29671, 126.836, { safeCount: 0 });
    expect(thinPins([faded, fits], view, 'medium').map((p) => p.id)).toEqual(['fits']);
    const few = pin('few', 37.2967, 126.836, { safeCount: 1 });
    const many = pin('many', 37.29671, 126.836, { safeCount: 3 });
    expect(thinPins([few, many], view, 'medium').map((p) => p.id)).toEqual(['many']);
    const unknown = pin('unknown', 37.2967, 126.836, { safeCount: null });
    const none = pin('none', 37.29671, 126.836, { safeCount: 0 });
    expect(thinPins([unknown, none], view, 'medium').map((p) => p.id)).toEqual(['none']);
  });

  test('two pins a few px apart across a grid line: only one is kept (#131 review)', () => {
    const d = OPENING_LATITUDE_DELTA;
    // slide a pair 5 px apart across 60 px, so some pairs straddle a cell border
    for (let step = 0; step < 30; step++) {
      const lat = LAT + pxLat(step * 2, d);
      const pair = [pin('a', lat, 126.836), pin('b', lat + pxLat(5, d), 126.836)];
      expect(thinPins(pair, region(d), 'medium')).toHaveLength(1);
      const sideBySide = [
        pin('a', 37.3, 126.836 + pxLng(step * 2, d)),
        pin('b', 37.3, 126.836 + pxLng(step * 2 + 5, d)),
      ];
      expect(thinPins(sideBySide, region(d), 'medium')).toHaveLength(1);
    }
  });

  test('icons 25 px apart side by side overlap (a 28 px icon), 45 px apart do not (#131 review)', () => {
    const d = OPENING_LATITUDE_DELTA;
    const near = [pin('a', LAT, 126.836), pin('b', LAT, 126.836 + pxLng(25, d))];
    expect(thinPins(near, region(d), 'medium')).toHaveLength(1);
    const apart = [pin('a', LAT, 126.836), pin('b', LAT, 126.836 + pxLng(45, d))];
    expect(thinPins(apart, region(d), 'medium')).toHaveLength(2);
  });

  test('full pins with names need more room side by side than up and down', () => {
    const d = MAX_LARGE_LATITUDE_DELTA;
    // 80 px apart: the 96 px wide names would touch side by side, but not stacked
    expect(
      thinPins([pin('a', LAT, 126.836), pin('b', LAT, 126.836 + pxLng(80, d))], region(d), 'large'),
    ).toHaveLength(1);
    expect(
      thinPins([pin('a', LAT, 126.836), pin('b', LAT + pxLat(80, d), 126.836)], region(d), 'large'),
    ).toHaveLength(2);
  });

  test('a shorter map on screen spaces pins further apart in degrees', () => {
    const d = OPENING_LATITUDE_DELTA;
    const pair = [pin('a', LAT, 126.836), pin('b', LAT + pxLat(45, d), 126.836)]; // 45 px apart on a 700 px map
    expect(thinPins(pair, region(d), 'medium', 700)).toHaveLength(2);
    expect(thinPins(pair, region(d), 'medium', 400)).toHaveLength(1); // only about 26 px apart on a 400 px map
  });

  test('pins far apart are all kept', () => {
    const spread = [
      pin('w', 37.2967, 126.834),
      pin('e', 37.2967, 126.838),
      pin('n', 37.2985, 126.836),
    ];
    expect(thinPins(spread, region(OPENING_LATITUDE_DELTA), 'medium')).toHaveLength(3);
  });

  test('the same pins win every time, so they do not swap while panning', () => {
    const view = region(OPENING_LATITUDE_DELTA);
    const crowd = Array.from({ length: 30 }, (_, i) =>
      pin(`p${i}`, 37.2967 + (i % 5) * 0.00002, 126.836 + i * 0.00001),
    );
    const first = thinPins(crowd, view, 'medium').map((p) => p.id);
    const again = thinPins([...crowd].reverse(), view, 'medium').map((p) => p.id);
    expect(again.sort()).toEqual(first.sort());
  });
});
