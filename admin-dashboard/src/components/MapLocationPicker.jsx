import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [18.4084, 76.5600];

function validPoint(latitude, longitude) {
  return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}

export default function MapLocationPicker({ latitude, longitude, onChange }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const lat = Number(latitude);
    const lng = Number(longitude);
    const center = validPoint(lat, lng) ? [lat, lng] : DEFAULT_CENTER;
    const map = L.map(containerRef.current, { scrollWheelZoom: true }).setView(center, 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);
    const icon = L.divIcon({
      className: 'plotby-location-marker-icon',
      html: '<span class="plotby-location-marker"></span>',
      iconSize: [28, 38],
      iconAnchor: [14, 38],
    });
    const marker = L.marker(center, { icon, draggable: true }).addTo(map);
    const updateLocation = point => {
      const nextLatitude = Number(point.lat.toFixed(7));
      const nextLongitude = Number(point.lng.toFixed(7));
      marker.setLatLng([nextLatitude, nextLongitude]);
      onChangeRef.current?.({ latitude: String(nextLatitude), longitude: String(nextLongitude) });
    };
    map.on('click', event => updateLocation(event.latlng));
    marker.on('dragend', () => updateLocation(marker.getLatLng()));
    mapRef.current = map;
    markerRef.current = marker;
    requestAnimationFrame(() => map.invalidateSize());

    return () => {
      mapRef.current = null;
      markerRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (!mapRef.current || !markerRef.current || !validPoint(lat, lng)) return;
    markerRef.current.setLatLng([lat, lng]);
    mapRef.current.panTo([lat, lng], { animate: false });
  }, [latitude, longitude]);

  return <div ref={containerRef} className="map-location-picker" aria-label="Select property location by clicking or dragging the marker" />;
}
