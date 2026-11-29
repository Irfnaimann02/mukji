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

const region = (latitudeDelta: number) => ({
  latitude: 37.2967,
  longitude: 126.836,
  latitudeDelta,
  longitudeDelta: latitudeDelta,
});

const pin = (
  id: string,
  latitude: number,
  longitude: number,
  extra: { faded?: boolean; badgeCount?: number } = {},
) => ({
  id,
  latitude,
  longitude,
  ...extra,
});

describe('search map zoom', () => {
  test('pins get smaller as you zoom out, then disappear past about 1.3 km', () => {
    expect(pinSizeFor(region(MAX_LARGE_LATITUDE_DELTA))).toBe('large');
    expect(pinSizeFor(region(OPENING_LATITUDE_DELTA))).toBe('medium'); // the map opens with pins showing
    expect(pinSizeFor(region(MAX_MEDIUM_LATITUDE_DELTA))).toBe('medium');
    expect(pinSizeFor(region(0.01))).toBe('dot');
    expect(pinSizeFor(region(MAX_PIN_LATITUDE_DELTA))).toBe('dot');
    expect(pinSizeFor(region(0.02))).toBeNull(); // 2.2 km: no pins any more
  });

  test('zoomed out too far: no pins at all', () => {
    const pins = [pin('centre', 37.2967, 126.836)];
    expect(zoomedInEnough(region(MAX_PIN_LATITUDE_DELTA * 2))).toBe(false);
    expect(pinsInView(pins, region(MAX_PIN_LATITUDE_DELTA * 2))).toEqual([]);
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

describe('pins never sit on top of each other', () => {
  // two restaurants 10 m apart: the same spot on screen unless zoomed right in
  const twins = [pin('a', 37.2967, 126.836), pin('b', 37.29679, 126.836)];

  test('two pins in the same spot: only one is drawn', () => {
    expect(pinsInView(twins, region(OPENING_LATITUDE_DELTA))).toHaveLength(1);
  });

  test('zooming in far enough shows both', () => {
    expect(pinsInView(twins, region(0.0005))).toHaveLength(2);
  });

  test('a place that fits the user wins over a faded one, then more badges win', () => {
    const view = region(OPENING_LATITUDE_DELTA);
    const faded = pin('faded', 37.2967, 126.836, { faded: true, badgeCount: 5 });
    const fits = pin('fits', 37.29671, 126.836, { badgeCount: 0 });
    expect(thinPins([faded, fits], view, 'medium').map((p) => p.id)).toEqual(['fits']);
    const few = pin('few', 37.2967, 126.836, { badgeCount: 1 });
    const many = pin('many', 37.29671, 126.836, { badgeCount: 3 });
    expect(thinPins([few, many], view, 'medium').map((p) => p.id)).toEqual(['many']);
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
