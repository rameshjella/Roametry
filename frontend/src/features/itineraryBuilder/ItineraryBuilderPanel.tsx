import { useMemo, useState } from "react";

import {
  itineraryEventKindLabel,
  itineraryStatusLabel,
  type ItineraryStatus,
  type SavedItineraryDefinition,
} from "./types";
import { ItineraryMapPanel } from "./ItineraryMapPanel";

export function ItineraryBuilderPanel({
  itinerary,
  onStatusChange,
  onDelete,
}: {
  itinerary: SavedItineraryDefinition;
  onStatusChange: (status: ItineraryStatus) => void;
  onDelete: () => void;
}) {
  const today = useMemo(() => formatDate(new Date()), []);
  const [expandedDays, setExpandedDays] = useState<Record<number, boolean>>({});
  const [activeMapDay, setActiveMapDay] = useState<"ALL" | number>("ALL");
  const [selectedMapPointId, setSelectedMapPointId] = useState<string | null>(null);
  const tripBrief = itinerary.trip_brief;
  const mapPoints = useMemo(
    () => [...(itinerary.map_points ?? [])].sort((a, b) => a.sequence - b.sequence),
    [itinerary.map_points]
  );

  const isExpanded = (dayNumber: number, date: string, state?: Record<number, boolean>) => {
    const snapshot = state ?? expandedDays;
    if (dayNumber in snapshot) {
      return Boolean(snapshot[dayNumber]);
    }
    return dayNumber === 1 || date === today;
  };

  const toggleDay = (dayNumber: number, date: string) => {
    setExpandedDays((current) => ({
      ...current,
      [dayNumber]: !isExpanded(dayNumber, date, current),
    }));
  };

  const onPrintBrief = () => {
    if (typeof window === "undefined") {
      return;
    }
    window.print();
  };

  const onSelectMapPoint = (pointId: string, dayNumber: number) => {
    setSelectedMapPointId(pointId);
    setActiveMapDay(dayNumber);
    setExpandedDays((current) => ({ ...current, [dayNumber]: true }));
  };

  const onFocusEventOnMap = (dayNumber: number, eventId: string) => {
    const point = mapPoints.find((item) => item.day_number === dayNumber && item.event_id === eventId);
    if (!point) {
      return;
    }
    onSelectMapPoint(point.id, dayNumber);
  };

  return (
    <section className="result-card itinerary-builder" aria-labelledby={`itinerary-${itinerary.id}`}>
      <div className="itinerary-header">
        <div>
          <p className="status-note result-recommendation-label">Build trip</p>
          <h3 id={`itinerary-${itinerary.id}`}>{itinerary.trip_name}</h3>
          <p className="status-note">
            {itinerary.origin}
            {" -> "}
            {itinerary.destinations.join(" -> ")}
          </p>
        </div>
        <p className="source-badge" role="status">
          Status: {itineraryStatusLabel(itinerary.status)}
        </p>
      </div>

      <div className="trip-option-grid">
        <div>
          <h4>Trip header</h4>
          <p>Dates: {itinerary.start_date} to {itinerary.end_date}</p>
          <p>
            Travelers: {itinerary.travelers} | Rooms: {itinerary.rooms}
          </p>
          <p>Trip type: {itinerary.trip_type === "ROUND_TRIP" ? "Round trip" : "One way"}</p>
          <p>Selected plan: {itinerary.selected_plan_id}</p>
          <p>Decision signal: {itinerary.decision_signal}</p>
        </div>
        <div>
          <h4>Known selections</h4>
          <p>Transportation: {itinerary.transportation_summary}</p>
          <p>Accommodation: {itinerary.accommodation_summary}</p>
          <p>Decision summary: {itinerary.decision_summary}</p>
        </div>
      </div>

      {itinerary.activity_provenance ? (
        <section className="result-card itinerary-context-card" aria-label="Activity data status">
          <h4>Destination activity context</h4>
          <p className="source-badge" role="status">
            {itinerary.activity_provenance.status} - {itinerary.activity_provenance.source_mode}
          </p>
          <p className="status-note">Provider: {itinerary.activity_provenance.provider_name}</p>
          <p className="status-note">Freshness: {itinerary.activity_provenance.freshness}</p>
          <p>{itinerary.activity_provenance.message}</p>
        </section>
      ) : null}

      {itinerary.plan_explanation ? (
        <section className="result-card" aria-label="Why this plan">
          <h4>Why this plan?</h4>
          {itinerary.plan_explanation.why.length > 0 ? (
            <ul>
              {itinerary.plan_explanation.why.map((line) => (
                <li key={`${itinerary.id}-why-${line}`}>{line}</li>
              ))}
            </ul>
          ) : null}
          <h5>Trade-offs</h5>
          {itinerary.plan_explanation.tradeoffs.length > 0 ? (
            <ul>
              {itinerary.plan_explanation.tradeoffs.map((line) => (
                <li key={`${itinerary.id}-tradeoff-expl-${line}`}>{line}</li>
              ))}
            </ul>
          ) : (
            <p className="status-note">No additional trade-offs were detected for this selection.</p>
          )}
          <h5>Assumptions</h5>
          <ul>
            {itinerary.plan_explanation.assumptions.map((line) => (
              <li key={`${itinerary.id}-assumption-${line}`}>{line}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <ItineraryMapPanel
        itinerary={itinerary}
        activeDay={activeMapDay}
        selectedPointId={selectedMapPointId}
        onDayChange={setActiveMapDay}
        onSelectPoint={onSelectMapPoint}
      />

      <div className="trip-action-row">
        <div className="field-group">
          <label htmlFor={`itinerary-status-${itinerary.id}`}>Trip status</label>
          <select
            id={`itinerary-status-${itinerary.id}`}
            value={itinerary.status}
            onChange={(event) => onStatusChange(event.target.value as ItineraryStatus)}
          >
            <option value="PLANNING">Planning</option>
            <option value="CHOSEN">Chosen</option>
            <option value="BUILDING">Building</option>
            <option value="READY">Ready</option>
          </select>
        </div>
        <button type="button" className="destructive-button" onClick={onDelete}>
          Delete itinerary
        </button>
        <button type="button" className="secondary-button no-print" onClick={onPrintBrief}>
          Print or save trip brief
        </button>
      </div>

      {tripBrief ? (
        <article className="trip-brief-artifact" aria-labelledby={`trip-brief-${itinerary.id}`}>
          <div className="trip-brief-header">
            <div>
              <p className="status-note result-recommendation-label">Shareable artifact</p>
              <h4 id={`trip-brief-${itinerary.id}`}>Trip brief</h4>
            </div>
            <p className="status-note">Built from selected plan data already in Roametry.</p>
          </div>

          <section aria-label="Trip overview" className="trip-brief-section">
            <h5>Overview</h5>
            <dl className="trip-brief-overview-grid">
              <div>
                <dt>Trip title</dt>
                <dd>{tripBrief.title}</dd>
              </div>
              <div>
                <dt>Route</dt>
                <dd>{tripBrief.route}</dd>
              </div>
              <div>
                <dt>Dates</dt>
                <dd>
                  {tripBrief.start_date} to {tripBrief.end_date}
                </dd>
              </div>
              <div>
                <dt>Travelers</dt>
                <dd>
                  {tripBrief.travelers} traveler(s), {tripBrief.rooms} room(s)
                </dd>
              </div>
            </dl>
          </section>

          <section aria-label="Confirmed selections" className="trip-brief-section">
            <h5>Selected transportation</h5>
            <p>{tripBrief.selected_transportation}</p>
            <h5>Accommodation</h5>
            <p>{tripBrief.accommodation}</p>
          </section>

          <section aria-label="Decision context" className="trip-brief-section">
            <h5>Decision summary</h5>
            <p>{tripBrief.decision_summary}</p>
            <h5>Preference summary</h5>
            <p>{tripBrief.preference_summary.headline}</p>
            {tripBrief.preference_summary.details.length > 0 ? (
              <ul>
                {tripBrief.preference_summary.details.map((line) => (
                  <li key={`${itinerary.id}-pref-${line}`}>{line}</li>
                ))}
              </ul>
            ) : null}
            {tripBrief.preference_summary.matched.length > 0 ? (
              <p>
                Matched: {tripBrief.preference_summary.matched.join(", ")}.
              </p>
            ) : null}
            {tripBrief.preference_summary.unmet.length > 0 ? (
              <p>
                Unmet: {tripBrief.preference_summary.unmet.join(", ")}.
              </p>
            ) : null}
            {tripBrief.preference_summary.penalties.length > 0 ? (
              <p>
                Penalties: {tripBrief.preference_summary.penalties.join(", ")}.
              </p>
            ) : null}
          </section>

          <section aria-label="Baseline and trade-offs" className="trip-brief-section">
            <h5>Baseline and trade-offs</h5>
            {tripBrief.baseline.source_label ? (
              <p className="status-note">Baseline source: {tripBrief.baseline.source_label}</p>
            ) : null}
            <p>{tripBrief.baseline.summary}</p>
            {tripBrief.baseline.details.length > 0 ? (
              <ul>
                {tripBrief.baseline.details.map((line) => (
                  <li key={`${itinerary.id}-baseline-${line}`}>{line}</li>
                ))}
              </ul>
            ) : null}
            {tripBrief.tradeoffs.length > 0 ? (
              <ul>
                {tripBrief.tradeoffs.map((line) => (
                  <li key={`${itinerary.id}-tradeoff-${line}`}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className="status-note">No additional measurable trade-offs are available yet.</p>
            )}
          </section>

          <section aria-label="Day-by-day itinerary" className="trip-brief-section">
            <h5>Day-by-day itinerary</h5>
            {tripBrief.days.length > 0 ? (
              <ol className="trip-brief-days-list">
                {tripBrief.days.map((day) => (
                  <li key={`${itinerary.id}-brief-day-${day.day_number}`}>
                    <p>
                      Day {day.day_number} - {day.date} - {day.title}
                    </p>
                    <p className="status-note">Location: {day.location}</p>
                    <ul>
                      {day.events.map((event, index) => (
                        <li key={`${itinerary.id}-brief-day-event-${day.day_number}-${index}`}>
                          {event.title}: {event.detail}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="status-note">No day-by-day entries are available for this trip yet.</p>
            )}
          </section>

          <section aria-label="Important caveats" className="trip-brief-section">
            <h5>Important caveats</h5>
            {tripBrief.caveats.length > 0 ? (
              <ul>
                {tripBrief.caveats.map((line) => (
                  <li key={`${itinerary.id}-caveat-${line}`}>{line}</li>
                ))}
              </ul>
            ) : (
              <p className="status-note">No additional caveats were returned for this selected plan.</p>
            )}
          </section>

          <section aria-label="Data and provenance notes" className="trip-brief-section">
            <h5>Data and provenance notes</h5>
            <ul>
              {tripBrief.provenance_notes.map((line) => (
                <li key={`${itinerary.id}-provenance-${line}`}>{line}</li>
              ))}
            </ul>
          </section>
        </article>
      ) : null}

      <section aria-label="Itinerary timeline" className="itinerary-days">
        <h4>Chronological itinerary</h4>
        <p className="status-note">
          Event labels: Confirmed, User provided, Planning placeholder, Unavailable information.
        </p>
        {itinerary.days.length === 0 ? (
          <p className="status-note">No date range is available to build daily structure yet.</p>
        ) : (
          itinerary.days
            .filter((day) => (activeMapDay === "ALL" ? true : day.day_number === activeMapDay))
            .map((day) => (
            <article
              key={`${itinerary.id}-day-${day.day_number}`}
              className={`journey-leg-card itinerary-day-card ${day.date === today ? "itinerary-day-current" : ""}`}
            >
              <div className="itinerary-day-header">
                <div>
                  <h5>
                    Day {day.day_number} - {day.date}
                  </h5>
                  <p className="status-note">{day.title}</p>
                  <p className="status-note">Location: {day.location}</p>
                </div>
                <div className="trip-option-actions">
                  {day.date === today ? <p className="source-badge">Current day</p> : null}
                  <button
                    type="button"
                    className="secondary-button"
                    aria-expanded={isExpanded(day.day_number, day.date)}
                    onClick={() => toggleDay(day.day_number, day.date)}
                  >
                    {isExpanded(day.day_number, day.date) ? "Collapse day" : "Expand day"}
                  </button>
                </div>
              </div>
              {isExpanded(day.day_number, day.date) ? (
                <ul className="itinerary-day-events">
                  {day.events.map((item) => (
                    <li
                      key={`${itinerary.id}-${day.day_number}-${item.id}`}
                      className={
                        selectedMapPointId &&
                        mapPoints.some(
                          (point) =>
                            point.id === selectedMapPointId &&
                            point.day_number === day.day_number &&
                            point.event_id === item.id
                        )
                          ? "itinerary-day-event-selected"
                          : ""
                      }
                    >
                      <p className={`source-badge itinerary-event-${item.kind.toLowerCase()}`}>
                        {itineraryEventKindLabel(item.kind)}
                      </p>
                      <p>
                        <strong>{item.title}:</strong> {item.detail}
                      </p>
                      {item.place?.latitude !== null && item.place?.longitude !== null ? (
                        <button
                          type="button"
                          className="ghost-button"
                          onClick={() => onFocusEventOnMap(day.day_number, item.id)}
                        >
                          Show on map
                        </button>
                      ) : null}
                      {item.place?.source_url ? (
                        <p className="status-note">
                          <a href={item.place.source_url} target="_blank" rel="noreferrer">
                            Open source reference
                          </a>
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : null}
              {day.summary ? (
                <div className="itinerary-day-summary">
                  <p className="status-note">Purpose: {day.summary.purpose}</p>
                  <p className="status-note">Intensity: {day.summary.intensity}</p>
                  {day.summary.areas_covered.length > 0 ? (
                    <p className="status-note">Areas: {day.summary.areas_covered.join(", ")}</p>
                  ) : null}
                  {day.summary.tradeoffs.length > 0 ? (
                    <p className="status-note">Trade-off: {day.summary.tradeoffs[0]}</p>
                  ) : null}
                </div>
              ) : null}
            </article>
          ))
        )}
        <p className="status-note">
          Next action: fill placeholders with your own plans and keep itinerary status updated as bookings are confirmed.
        </p>
      </section>
    </section>
  );
}


function formatDate(value: Date): string {
  const year = value.getFullYear();
  const month = `${value.getMonth() + 1}`.padStart(2, "0");
  const day = `${value.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
}

