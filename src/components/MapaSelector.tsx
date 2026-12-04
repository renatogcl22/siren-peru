"use client";

import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";

const icon = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

// 1. Componente para mover el mapa cuando el GPS o el clic cambian la posición
function ChangeView({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 16); 
  }, [center, map]);
  return null;
}

// 2. Componente para detectar el CLIC en el mapa
function LocationMarker({ 
  position, 
  setPosition 
}: { 
  position: { lat: number; lng: number } | null; 
  setPosition: (pos: { lat: number; lng: number }) => void; 
}) {
  useMapEvents({
    click(e) {
      // Cuando el usuario hace clic, guardamos las coordenadas
      setPosition(e.latlng);
    },
  });

  return position === null ? null : (
    <Marker position={position} icon={icon} />
  );
}

type MapaSelectorProps = {
  position: { lat: number; lng: number } | null;
  setPosition: (pos: { lat: number; lng: number }) => void;
};

export default function MapaSelector({ position, setPosition }: MapaSelectorProps) {
  const defaultCenter = { lat: -9.19, lng: -75.015 };

  return (
    <div className="w-full h-full relative z-0">
      <MapContainer
        center={position || defaultCenter}
        zoom={position ? 16 : 5}
        style={{ height: "100%", width: "100%" }}
        zoomControl={false}
      >
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        
        {/* Aquí va el componente que detecta el clic y pinta el pin */}
        <LocationMarker position={position} setPosition={setPosition} />
        
        {/* Aquí va el componente que hace zoom si el GPS cambia la posición */}
        {position && <ChangeView center={position} />}
      </MapContainer>
    </div>
  );
}