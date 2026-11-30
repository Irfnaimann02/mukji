import 'leaflet/dist/leaflet.css';

import { MapContainer, TileLayer } from 'react-leaflet';

import type { Point } from '@/logic/nearby-service';

// Web-only base map. Restaurant entries remain available in the list on the map screen;
// this component intentionally renders no app-generated restaurant markers.
type Props = {
  centre: Point;
};

export function WebMap({ centre }: Props) {
  return (
    <MapContainer center={[centre.lat, centre.lng]} zoom={15} style={{ height: '100%', width: '100%' }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
    </MapContainer>
  );
}
