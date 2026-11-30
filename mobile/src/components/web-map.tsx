import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';

import { FOOD_TYPE_ICON } from '@/components/restaurant-pin';
import type { MapPin } from '@/logic/map-pins';
import type { Point } from '@/logic/nearby-service';

// #63 follow-up: a real map in the browser (react-native-maps has no web support).
// Leaflet + CARTO/OpenStreetMap tiles: free, no API key. Same pins and
// "X safe for you" bubble as the phone map. Web only: imported by map.web.tsx.
type Props = {
  pins: MapPin[];
  centre: Point;
  safeLabel: (count: number) => string;
  openLabel: string;
  onOpen: (id: string) => void;
};

// The pin: white circle with the food-type emoji, green ring, and the safe count.
// Only the emoji and a number go into this HTML, never restaurant text.
function pinIcon(pin: MapPin): L.DivIcon {
  const ring = pin.faded ? '#A39A94' : '#2e7d32';
  const bubble =
    pin.profileSet && pin.safeCount !== null && pin.safeCount > 0
      ? `<span style="position:absolute;top:-6px;right:-8px;min-width:18px;height:18px;padding:0 4px;border-radius:9px;background:#2e7d32;color:#fff;font:700 11px sans-serif;display:flex;align-items:center;justify-content:center">${pin.safeCount}</span>`
      : '';
  return L.divIcon({
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `<div style="position:relative;width:36px;height:36px;border-radius:18px;background:#fff;border:2px solid ${ring};opacity:${pin.faded ? 0.5 : 1};display:flex;align-items:center;justify-content:center;font-size:18px;box-shadow:0 1px 4px rgba(0,0,0,.25)">${FOOD_TYPE_ICON[pin.foodType]}${bubble}</div>`,
  });
}

export function WebMap({ pins, centre, safeLabel, openLabel, onOpen }: Props) {
  return (
    <MapContainer center={[centre.lat, centre.lng]} zoom={15} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {pins.map((pin) => (
        <Marker key={pin.id} position={[pin.latitude, pin.longitude]} icon={pinIcon(pin)}>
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
      ))}
    </MapContainer>
  );
}