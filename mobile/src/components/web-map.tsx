import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useCallback, useEffect, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMapEvents, ZoomControl } from 'react-leaflet';

import { FOOD_TYPE_ICON } from '@/components/restaurant-pin';
import type { MapPin } from '@/logic/map-pins';
import { pinsInView, pinSizeFor, type MapRegion, type PinSize } from '@/logic/map-zoom';
import type { Point } from '@/logic/nearby-service';

// #63 follow-up: a real map in the browser (react-native-maps has no web support).
// Leaflet + OpenStreetMap tiles: free, no API key. Web only: imported by map.web.tsx.
// Same rules as the phone map (map-zoom.ts): only pins on screen are drawn, pins that would
// touch are thinned out, pins shrink as you zoom out, and past a limit none are drawn.
// Drawing all ~600 pins at once made phone browsers slow and sometimes crash.
type Props = {
  pins: MapPin[];
  centre: Point;
  safeLabel: (count: number) => string;
  openLabel: string;
  zoomInLabel: string;
  onOpen: (id: string) => void;
};

// About the phone map's opening view (roughly 450 m tall), so pins open as icons, not dots.
// Zoom 17 was just past the icon limit on a phone screen; zoomSnap 0.5 allows 17.5.
const OPENING_ZOOM = 17.5;

// Only the emoji and a number go into this HTML, never restaurant text.
function pinIcon(pin: MapPin, size: PinSize): L.DivIcon {
  const ring = pin.faded ? '#A39A94' : '#2e7d32';
  const opacity = pin.faded ? 0.5 : 1;
  if (size === 'dot') {
    return L.divIcon({
      className: '',
      iconSize: [14, 14],
      iconAnchor: [7, 7],
      html: `<div style="width:14px;height:14px;border-radius:7px;background:${ring};opacity:${opacity};border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.3)"></div>`,
    });
  }
  const px = size === 'large' ? 36 : 28;
  const bubble =
    size === 'large' && pin.profileSet && pin.safeCount !== null && pin.safeCount > 0
      ? `<span style="position:absolute;top:-6px;right:-8px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#2e7d32;color:#fff;font:700 11px sans-serif;display:flex;align-items:center;justify-content:center">${pin.safeCount}</span>`
      : '';
  return L.divIcon({
    className: '',
    iconSize: [px, px],
    iconAnchor: [px / 2, px / 2],
    html: `<div style="position:relative;width:${px}px;height:${px}px;border-radius:${px / 2}px;background:#fff;border:2px solid ${ring};opacity:${opacity};display:flex;align-items:center;justify-content:center;font-size:${size === 'large' ? 18 : 14}px;box-shadow:0 1px 4px rgba(0,0,0,.25)">${FOOD_TYPE_ICON[pin.foodType]}${bubble}</div>`,
  });
}

function regionOf(map: L.Map): MapRegion {
  const bounds = map.getBounds();
  const centre = map.getCenter();
  return {
    latitude: centre.lat,
    longitude: centre.lng,
    latitudeDelta: bounds.getNorth() - bounds.getSouth(),
    longitudeDelta: bounds.getEast() - bounds.getWest(),
  };
}

// Tells WebMap which part of the map is on screen, like the phone map's onRegionChangeComplete.
function ViewTracker({ onChange }: { onChange: (region: MapRegion, heightPx: number) => void }) {
  const map = useMapEvents({
    moveend: () => onChange(regionOf(map), map.getSize().y), // also fires after a zoom
  });
  useEffect(() => {
    onChange(regionOf(map), map.getSize().y); // the first view
  }, [map, onChange]);
  return null;
}

export function WebMap({ pins, centre, safeLabel, openLabel, zoomInLabel, onOpen }: Props) {
  const [view, setView] = useState<{ region: MapRegion; heightPx: number } | null>(null);
  const onViewChange = useCallback((region: MapRegion, heightPx: number) => setView({ region, heightPx }), []);

  const size = view ? pinSizeFor(view.region) : null;
  const visible = view ? pinsInView(pins, view.region, view.heightPx) : [];

  return (
    <div style={{ position: 'relative', height: '100%', width: '100%' }}>
      <MapContainer
        center={[centre.lat, centre.lng]}
        zoom={OPENING_ZOOM}
        zoomSnap={0.5}
        zoomControl={false}
        style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {/* bottom right: the search bar covers the top left */}
        <ZoomControl position="bottomright" />
        <ViewTracker onChange={onViewChange} />
        {size
          ? visible.map((pin) => (
              <Marker key={pin.id} position={[pin.latitude, pin.longitude]} icon={pinIcon(pin, size)}>
                <Popup>
                  <strong>{pin.name}</strong>
                  {pin.profileSet && pin.safeCount !== null ? <div>{safeLabel(pin.safeCount)}</div> : null}
                  <button
                    type="button"
                    onClick={() => onOpen(pin.id)}
                    style={{ display: 'block', marginTop: 6, padding: '4px 10px', border: 0, borderRadius: 8, background: '#2e7d32', color: '#fff', cursor: 'pointer' }}>
                    {openLabel}
                  </button>
                </Popup>
              </Marker>
            ))
          : null}
      </MapContainer>
      {view && !size ? (
        <div
          style={{
            // top 116: below the search bar and the filter
            position: 'absolute', top: 116, left: '50%', transform: 'translateX(-50%)', zIndex: 1000,
            background: '#fff', padding: '6px 14px', borderRadius: 16, boxShadow: '0 1px 4px rgba(0,0,0,.25)',
            font: '600 13px sans-serif', color: '#1E1E1E', whiteSpace: 'nowrap',
          }}>
          {zoomInLabel}
        </div>
      ) : null}
    </div>
  );
}
