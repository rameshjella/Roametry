import { useEffect, useMemo } from "react";
import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";
import "leaflet/dist/leaflet.css";

import type { SavedItineraryDefinition } from "./types";

type DayFilter = "ALL" | number;

export function ItineraryMapPanel({
  itinerary,
  activeDay,
  selectedPointId,
  onDayChange,
  onSelectPoint,
}: {
  itinerary: SavedItineraryDefinition;
  activeDay: DayFilter;
  selectedPointId: string | null;
  onDayChange: (nextDay: DayFilter) => void;
  onSelectPoint: (pointId: string, dayNumber: number) => void;
}) {
  const points = useMemo(
    () => [...(itinerary.map_points ?? [])].sort((a, b) => a.sequence - b.sequence),
    [itinerary.map_points]
  );
  const availableDays = useMemo(
    () => Array.from(new Set(points.map((item) => item.day_number))).sort((a, b) => a - b),
    [points]
  );

  const filteredPoints = useMemo(() => {
    if (activeDay === "ALL") {
      return points;
    }
    return points.filter((item) => item.day_number === activeDay);
  }, [activeDay, points]);

  const center = useMemo(() => {
    if (filteredPoints.length > 0) {
      return [filteredPoints[0].latitude, filteredPoints[0].longitude] as [number, number];
    }
    if (points.length > 0) {
      return [points[0].latitude, points[0].longitude] as [number, number];
    }
    if (
      typeof itinerary.destination_context?.latitude === "number"
      && typeof itinerary.destination_context?.longitude === "number"
    ) {
      return [itinerary.destination_context.latitude, itinerary.destination_context.longitude] as [number, number];
    }
    return [20.5937, 78.9629] as [number, number];
  }, [filteredPoints, points, itinerary.destination_context]);

  const bounds = useMemo(() => {
    if (filteredPoints.length < 2) {
      return null;
    }
    return filteredPoints.map((point) => [point.latitude, point.longitude]) as LatLngBoundsExpression;
  }, [filteredPoints]);

  const allDayButtons = useMemo(() => {
    if (availableDays.length === 0) {
      return ["ALL"] as DayFilter[];
    }
    return ["ALL", ...availableDays] as DayFilter[];
  }, [availableDays]);

  const selectedPoint = selectedPointId
    ? points.find((item) => item.id === selectedPointId) ?? null
    : null;
  const mapStateMessage = renderMapState(itinerary, filteredPoints.length);

  const geo = itinerary.geographic_overview;
  const dayGeo = itinerary.day_geography ?? [];

  return (
    <section className="result-card itinerary-map-card" aria-label="Geographic planning map">
      <div className="itinerary-map-header">
        <div>
          <h4>Trip map</h4>
          <p className="status-note">
            Planned sequence uses straight-line connections from available coordinates. This is not turn-by-turn routing.
          </p>
        </div>
        {geo ? (
          <p className="source-badge" role="status">
            Geographic fit: {geo.fit}
          </p>
        ) : null}
      </div>

      <div className="itinerary-day-filter" role="tablist" aria-label="Filter map by day">
        {allDayButtons.map((buttonDay) => {
          const active = activeDay === buttonDay;
          const label = buttonDay === "ALL" ? "All" : `Day ${buttonDay}`;
          return (
            <button
              key={`map-day-${label}`}
              type="button"
              role="tab"
              aria-selected={active}
              className={active ? "secondary-button" : "ghost-button"}
              onClick={() => onDayChange(buttonDay)}
            >
              {label}
            </button>
          );
        })}
      </div>

      {mapStateMessage ? (
        <p className="status-note" role="status">
          {mapStateMessage}
        </p>
      ) : (
        <>
          <div className="itinerary-map-canvas" role="region" aria-label="OpenStreetMap itinerary view">
            <MapContainer center={center} zoom={12} scrollWheelZoom className="itinerary-leaflet-map">
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FitBounds bounds={bounds} />
              {filteredPoints.length > 1 ? (
                <Polyline
                  positions={filteredPoints.map((point) => [point.latitude, point.longitude])}
                  pathOptions={{ color: "#4864e4", weight: 3, dashArray: "6 6" }}
                />
              ) : null}
              {filteredPoints.map((point) => {
                const selected = point.id === selectedPointId;
                return (
                  <CircleMarker
                    key={point.id}
                    center={[point.latitude, point.longitude]}
                    radius={selected ? 8 : 6}
                    pathOptions={{
                      color: selected ? "#1f2b68" : "#3b4fd6",
                      fillColor: selected ? "#1f2b68" : "#6f82f5",
                      fillOpacity: 0.95,
                      weight: selected ? 3 : 2,
                    }}
                    eventHandlers={{
                      click: () => onSelectPoint(point.id, point.day_number),
                    }}
                  >
                    <Popup>
                      <p>
                        <strong>{point.label}</strong>
                      </p>
                      <p>Day {point.day_number}</p>
                      <p>Category: {point.category}</p>
                      <p>Source: {point.source}</p>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          </div>

          <div className="itinerary-map-legend" aria-label="Map legend">
            <p>
              <span className="legend-dot planned-stop" aria-hidden="true" /> Planned stop
            </p>
            <p>
              <span className="legend-dot selected-stop" aria-hidden="true" /> Selected stop
            </p>
            <p>
              <span className="legend-line" aria-hidden="true" /> Planned sequence
            </p>
          </div>

          <div className="itinerary-map-list" aria-label="Mapped stops list">
            <p className="status-note">Mapped stops</p>
            <ul>
              {filteredPoints.slice(0, 16).map((point) => (
                <li key={`mapped-stop-${point.id}`}>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => onSelectPoint(point.id, point.day_number)}
                  >
                    Day {point.day_number}: {point.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {selectedPoint ? (
            <article className="result-card itinerary-map-detail" aria-label="Selected place details">
              <h5>{selectedPoint.label}</h5>
              <p className="status-note">Day {selectedPoint.day_number} planned stop</p>
              <p>Category: {selectedPoint.category}</p>
              <p>Source: {selectedPoint.source}</p>
              {selectedPoint.source_url ? (
                <p>
                  <a href={selectedPoint.source_url} target="_blank" rel="noreferrer">
                    Open source reference
                  </a>
                </p>
              ) : null}
            </article>
          ) : null}
        </>
      )}

      {geo ? (
        <div className="itinerary-geo-notes" aria-label="Geographic trade-offs">
          <p className="status-note">
            Mapped stops: {geo.mapped_stops}/{geo.total_stops}
            {geo.total_sequence_distance_km !== null
              ? ` | Total planned sequence: ${geo.total_sequence_distance_km.toFixed(1)} km`
              : ""}
            {geo.max_day_spread_km !== null
              ? ` | Max day spread: ${geo.max_day_spread_km.toFixed(1)} km`
              : ""}
          </p>
          <ul>
            {geo.tradeoff_notes.map((line) => (
              <li key={`${itinerary.id}-geo-note-${line}`}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}

      {dayGeo.length > 0 ? (
        <div className="itinerary-day-geo-summary" aria-label="Day geography summary">
          {dayGeo
            .filter((item) => (activeDay === "ALL" ? true : item.day_number === activeDay))
            .map((item) => (
              <p key={`${itinerary.id}-day-geo-${item.day_number}`} className="status-note">
                Day {item.day_number}: {item.summary}
              </p>
            ))}
        </div>
      ) : null}
    </section>
  );
}

function renderMapState(itinerary: SavedItineraryDefinition, filteredCount: number): string | null {
  const geo = itinerary.geographic_overview;
  if (itinerary.activity_provenance?.status === "UNAVAILABLE") {
    return "Map data is temporarily unavailable.";
  }
  if (!itinerary.days.length) {
    return "Create your itinerary to see your planned route.";
  }
  if (!geo && filteredCount === 0) {
    return "No mapped places found for this destination.";
  }
  if (geo?.status === "NO_COORDINATES") {
    return "We don't have reliable location data for these places.";
  }
  if (geo?.status === "PARTIAL") {
    return "Some place locations are unavailable.";
  }
  if (filteredCount === 0) {
    return "No mapped places found for this day filter.";
  }
  return null;
}

function FitBounds({ bounds }: { bounds: LatLngBoundsExpression | null }) {
  const map = useMap();

  useEffect(() => {
    if (!bounds) {
      return;
    }
    map.fitBounds(bounds, { padding: [24, 24] });
  }, [bounds, map]);

  return null;
}

