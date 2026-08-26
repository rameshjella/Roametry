import {
  itineraryStatusLabel,
  type ItineraryStatus,
  type SavedItineraryDefinition,
} from "./types";

export function ItineraryBuilderPanel({
  itinerary,
  onStatusChange,
  onDelete,
}: {
  itinerary: SavedItineraryDefinition;
  onStatusChange: (status: ItineraryStatus) => void;
  onDelete: () => void;
}) {
  return (
    <section className="result-card itinerary-builder" aria-labelledby={`itinerary-${itinerary.id}`}>
      <div className="itinerary-header">
        <div>
          <p className="status-note result-recommendation-label">Build my trip</p>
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
        <button type="button" className="secondary-button" onClick={onDelete}>
          Delete itinerary
        </button>
      </div>

      <section aria-label="Itinerary timeline" className="itinerary-days">
        <h4>Chronological itinerary</h4>
        {itinerary.days.length === 0 ? (
          <p className="status-note">No date range is available to build daily structure yet.</p>
        ) : (
          itinerary.days.map((day) => (
            <article key={`${itinerary.id}-day-${day.day_number}`} className="journey-leg-card">
              <h5>
                Day {day.day_number} - {day.date}
              </h5>
              <p className="status-note">{day.title}</p>
              <ul>
                {day.items.map((item) => (
                  <li key={`${itinerary.id}-${day.day_number}-${item}`}>{item}</li>
                ))}
              </ul>
            </article>
          ))
        )}
      </section>
    </section>
  );
}

