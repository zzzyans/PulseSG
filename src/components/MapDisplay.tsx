// src/components/MapDisplay.tsx
"use client";

import { MapContainer, TileLayer, GeoJSON } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { DengueFeature } from "@/types"; 
import type { LatLngExpression, Layer } from "leaflet";

function getAlertColor(caseCount: number): string {
  if (caseCount >= 10) {
    return "#D93025"; 
  }
  return "#F29900";
}

// Leaflet popups render raw HTML, so escape upstream text before interpolating it.
function escapeHtml(text: string): string {
  return text.replace(
    /[&<>"']/g,
    (ch) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!,
  );
}

interface MapDisplayProps {
  geoJsonData: GeoJSON.FeatureCollection | null;
}

export default function MapDisplay({ geoJsonData }: MapDisplayProps) {
  const position: LatLngExpression = [1.3521, 103.8198];

  const styleFeature = (feature?: GeoJSON.Feature) => {
    const props = feature?.properties as DengueFeature["properties"];
    const caseCount = Number(props?.CASE_SIZE) || 0;
    return {
      fillColor: getAlertColor(caseCount),
      weight: 1,
      opacity: 1,
      color: "white",
      fillOpacity: 0.65,
    };
  };

  const onEachFeature = (feature: GeoJSON.Feature, layer: Layer) => {
    const props = feature.properties as DengueFeature["properties"];
    if (props) {
      const caseCount = Number(props.CASE_SIZE) || 0;
      const alertLevel = caseCount >= 10 ? "Red Alert" : "Yellow Alert";
      const alertColor = getAlertColor(caseCount);

      const popupContent = `
        <div style="font-family: sans-serif; line-height: 1.5;">
          <b style="font-size: 14px;">${escapeHtml(String(props.LOCALITY ?? ""))}</b>
          <hr style="margin: 4px 0; border-top: 1px solid #eee;" />
          Case Count: <strong style="color: ${alertColor};">${caseCount}</strong>
          <br />
          Alert Level: <strong style="color: ${alertColor};">${alertLevel}</strong>
        </div>
      `;
      layer.bindPopup(popupContent);
    }
  };

  return (
    <MapContainer
      center={position}
      zoom={12}
      style={{ height: "100%", width: "100%", borderRadius: "0.5rem" }}
    >
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        attribution="Tiles &copy; Esri &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors"
        maxZoom={16}
      />
      {/* Labels layer: place and road names drawn above the grey base */}
      <TileLayer url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}" maxZoom={16} />
      {geoJsonData && (
        <GeoJSON
          data={geoJsonData}
          style={styleFeature}
          onEachFeature={onEachFeature}
        />
      )}
    </MapContainer>
  );
}