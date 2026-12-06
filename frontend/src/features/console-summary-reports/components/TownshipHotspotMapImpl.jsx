import { useEffect, useRef } from "react";
import { Circle, MapContainer, Marker, TileLayer, Tooltip, ZoomControl, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { cn } from "@/lib/utils";
import { useMapStyle } from "@/components/map/useMapStyle";
import MapStyleSwitcher from "@/components/map/MapStyleSwitcher";
import { HOTSPOT_TIERS } from "../lib/summaryReportsAnalytics";

const DEFAULT_CENTER = [16.8200, 96.1550];
const DEFAULT_ZOOM = 12;

function townshipBadgeIcon(count, color, selected) {
  const size = selected ? 34 : 28;
  const ring = selected ? "0 0 0 4px rgba(255,255,255,0.95), 0 4px 12px rgba(0,0,0,0.35)" : "0 2px 6px rgba(0,0,0,0.3)";
  return L.divIcon({
    className: "",
    html: `<span style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:#fff;font-weight:700;font-size:${selected ? 13 : 11}px;border:2px solid #fff;box-shadow:${ring};">${count}</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

function HotspotMapController({ townships, selectedTownship }) {
  const map = useMap();
  const hasFitRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => map.invalidateSize(), 150);
    return () => clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (hasFitRef.current || townships.length === 0) return;
    hasFitRef.current = true;
    const bounds = L.latLngBounds(townships.map((t) => [t.latitude, t.longitude]));
    map.fitBounds(bounds, { padding: [45, 45], maxZoom: 13 });
  }, [map, townships]);

  useEffect(() => {
    if (!selectedTownship) return;
    const match = townships.find((t) => t.township === selectedTownship);
    if (!match) return;
    map.setView([match.latitude, match.longitude], 14, { animate: true });
  }, [map, selectedTownship, townships]);

  return null;
}

export default function TownshipHotspotMapImpl({
  townships = [],
  selectedTownship = null,
  onSelectTownship,
  className,
}) {
  const { mapStyle, setMapStyle, currentConfig } = useMapStyle();

  return (
    <div className={cn("relative isolate h-full w-full overflow-hidden rounded-xl border border-console-border", className)}>
      <MapContainer
        center={DEFAULT_CENTER}
        zoom={DEFAULT_ZOOM}
        scrollWheelZoom
        zoomControl={false}
        className="h-full w-full"
      >
        <ZoomControl position="bottomright" />
        <HotspotMapController townships={townships} selectedTownship={selectedTownship} />

        {currentConfig.labelsUrl ? (
          <>
            <TileLayer
              key={`${currentConfig.id}-base`}
              url={currentConfig.url}
              className={currentConfig.tileClassName || undefined}
              attribution={currentConfig.attribution}
              maxZoom={currentConfig.maxZoom ?? 19}
              maxNativeZoom={currentConfig.maxNativeZoom ?? 19}
            />
            <TileLayer
              key={`${currentConfig.id}-labels`}
              url={currentConfig.labelsUrl}
              className={currentConfig.labelsClassName || undefined}
              maxZoom={currentConfig.maxZoom ?? 19}
              maxNativeZoom={currentConfig.maxNativeZoom ?? 19}
            />
          </>
        ) : (
          <TileLayer
            key={currentConfig.id}
            url={currentConfig.url}
            className={currentConfig.tileClassName || undefined}
            attribution={currentConfig.attribution}
            maxZoom={currentConfig.maxZoom ?? 19}
            maxNativeZoom={currentConfig.maxNativeZoom ?? 19}
          />
        )}

        {townships.map((t) => {
          const isSelected = selectedTownship === t.township;
          return (
            <Circle
              key={`${t.township}-zone`}
              center={[t.latitude, t.longitude]}
              radius={t.radiusMeters}
              pathOptions={{
                color: t.tier.color,
                weight: isSelected ? 3 : 1.75,
                fillColor: t.tier.fillColor,
                fillOpacity: isSelected ? 0.42 : 0.24,
              }}
              eventHandlers={{
                click: () => onSelectTownship?.(t.township),
              }}
            />
          );
        })}

        {townships.map((t) => {
          const isSelected = selectedTownship === t.township;
          return (
            <Marker
              key={`${t.township}-pin`}
              position={[t.latitude, t.longitude]}
              icon={townshipBadgeIcon(t.count, t.tier.color, isSelected)}
              zIndexOffset={isSelected ? 1000 : t.count * 10}
              eventHandlers={{
                click: () => onSelectTownship?.(t.township),
              }}
            >
              <Tooltip direction="top" offset={[0, -14]} opacity={1}>
                <div className="min-w-[170px] space-y-1 p-0.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-neutral-900">{t.township}</span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-bold text-white"
                      style={{ backgroundColor: t.tier.color }}
                    >
                      {t.tier.shortLabel}
                    </span>
                  </div>
                  <p className="text-neutral-700">
                    <span className="font-semibold">{t.count}</span> issue{t.count === 1 ? "" : "s"} ({t.sharePercent}%)
                  </p>
                  <p className="text-[11px] text-neutral-500">Top: {t.topCategory}</p>
                  <p className="text-[11px] text-neutral-500">
                    Open: {t.openCount} · Resolved: {t.resolvedCount}
                  </p>
                </div>
              </Tooltip>
            </Marker>
          );
        })}
      </MapContainer>

      <MapStyleSwitcher currentStyle={mapStyle} onSelectStyle={setMapStyle} />

      {/* Township Severity Legend */}
      <div className="pointer-events-auto absolute top-3 left-3 z-[500] flex flex-wrap items-center gap-2.5 rounded-xl border border-console-border bg-surface/95 px-3 py-2 text-[11px] font-semibold shadow-md backdrop-blur-xs">
        {Object.values(HOTSPOT_TIERS).map((tier) => (
          <span key={tier.key} className="inline-flex items-center gap-1.5 text-ink">
            <span className={cn("size-2.5 rounded-full", tier.dotClass)} />
            <span>{tier.shortLabel}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
