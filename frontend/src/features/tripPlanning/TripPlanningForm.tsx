import { FormEvent, useMemo, useState } from "react";

import { ApiClientError, ValidationApiError } from "../../services/apiClient";
import { planTrip } from "../../services/tripPlanningApi";
import type { ValidationMessage } from "../../types/planning";
import type { TripOption, TripPlanningRequest, TripPlanningResponse } from "../../types/trips";

type FormState = {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  travelers: string;
  rooms: string;
};

type UiStatus =
  | "IDLE"
  | "LOADING"
  | "SUCCESS"
  | "PARTIAL_SUCCESS"
  | "EMPTY"
  | "VALIDATION_ERROR"
  | "API_ERROR";

const initialState: FormState = {
  origin: "HYD",
  destination: "GOI",
  departureDate: "",
  returnDate: "",
  travelers: "2",
  rooms: "1",
};

export function TripPlanningForm() {
  const [form, setForm] = useState<FormState>(initialState);
  const [status, setStatus] = useState<UiStatus>("IDLE");
  const [response, setResponse] = useState<TripPlanningResponse | null>(null);
  const [validationMessages, setValidationMessages] = useState<ValidationMessage[]>([]);
  const [apiMessage, setApiMessage] = useState("");

  const isLoading = status === "LOADING";

  const messageMap = useMemo(() => {
    return validationMessages.reduce<Record<string, string>>((acc, message) => {
      if (!acc[message.field]) {
        acc[message.field] = message.message;
      }
      return acc;
    }, {});
  }, [validationMessages]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("LOADING");
    setValidationMessages([]);
    setApiMessage("");
    setResponse(null);

    const payload: TripPlanningRequest = {
      origin: form.origin,
      destination: form.destination,
      departure_date: form.departureDate,
      return_date: form.returnDate,
      travelers: Number(form.travelers),
      rooms: Number(form.rooms),
      trip_type: "ROUND_TRIP",
    };

    try {
      const result = await planTrip(payload);
      setResponse(result);

      if (result.planning_status === "PARTIAL_SUCCESS") {
        setStatus("PARTIAL_SUCCESS");
      } else if (result.trip_options.length === 0) {
        setStatus("EMPTY");
      } else {
        setStatus("SUCCESS");
      }
    } catch (error) {
      if (error instanceof ValidationApiError) {
        setValidationMessages(error.details.map((item) => ({ ...item, severity: "error" })));
        setStatus("VALIDATION_ERROR");
        return;
      }

      setApiMessage(
        error instanceof ApiClientError
          ? error.message
          : "Unable to build trip options right now."
      );
      setStatus("API_ERROR");
    }
  };

  return (
    <section className="surface-card" aria-labelledby="trip-planning-title">
      <h2 id="trip-planning-title">Trip Planning</h2>
      <p className="section-intro">
        Enter your trip once and compare coherent flight + stay options with clear
        estimated total cost.
      </p>

      <form className="preview-form" onSubmit={onSubmit} noValidate>
        <div className="field-group">
          <label htmlFor="trip-origin">Trip origin</label>
          <input
            id="trip-origin"
            type="text"
            value={form.origin}
            onChange={(event) => setForm((current) => ({ ...current, origin: event.target.value }))}
            placeholder="e.g., HYD"
            aria-invalid={Boolean(messageMap.origin)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="trip-destination">Trip destination</label>
          <input
            id="trip-destination"
            type="text"
            value={form.destination}
            onChange={(event) => setForm((current) => ({ ...current, destination: event.target.value }))}
            placeholder="e.g., GOI or Goa"
            aria-invalid={Boolean(messageMap.destination)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="trip-departure-date">Trip departure date</label>
          <input
            id="trip-departure-date"
            type="date"
            value={form.departureDate}
            onChange={(event) => setForm((current) => ({ ...current, departureDate: event.target.value }))}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="trip-return-date">Trip return date</label>
          <input
            id="trip-return-date"
            type="date"
            value={form.returnDate}
            onChange={(event) => setForm((current) => ({ ...current, returnDate: event.target.value }))}
            aria-invalid={Boolean(messageMap.return_date)}
            required
          />
          {messageMap.return_date ? <p className="field-error">{messageMap.return_date}</p> : null}
        </div>

        <div className="field-group">
          <label htmlFor="trip-travelers">Trip travelers</label>
          <input
            id="trip-travelers"
            type="number"
            min={1}
            max={9}
            value={form.travelers}
            onChange={(event) => setForm((current) => ({ ...current, travelers: event.target.value }))}
            aria-invalid={Boolean(messageMap.travelers)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="trip-rooms">Trip rooms</label>
          <input
            id="trip-rooms"
            type="number"
            min={1}
            max={4}
            value={form.rooms}
            onChange={(event) => setForm((current) => ({ ...current, rooms: event.target.value }))}
            aria-invalid={Boolean(messageMap.rooms)}
            required
          />
        </div>

        <button type="submit" className="primary-button" disabled={isLoading}>
          {isLoading ? "Building your trip options..." : "Plan my trip"}
        </button>
      </form>

      {status === "LOADING" ? (
        <p className="status-note" role="status">
          Building your trip options...
        </p>
      ) : null}

      {status === "SUCCESS" && response ? <TripOptionsView response={response} /> : null}

      {status === "PARTIAL_SUCCESS" && response ? (
        <section className="result-card" role="status" aria-live="polite">
          <h3>Partial trip results</h3>
          <p>
            One domain is currently unavailable, so complete trip combinations cannot
            be generated yet.
          </p>
          <ul>
            {response.domain_outcomes.map((item) => (
              <li key={item.domain}>
                {item.domain}: {item.message}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "EMPTY" && response ? (
        <section className="result-card" role="status" aria-live="polite">
          <h3>No compatible trip options found</h3>
          <p>
            Try adjusting destination, trip dates, or room count to unlock more
            compatible combinations.
          </p>
          <p className="status-note">Source mode: {response.source.source_mode}</p>
        </section>
      ) : null}

      {status === "VALIDATION_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Please review your trip details</h3>
          <ul>
            {validationMessages.map((item) => (
              <li key={`${item.field}-${item.code}`}>{item.message}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "API_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Trip planning is unavailable</h3>
          <p>{apiMessage || "Please retry in a moment."}</p>
        </section>
      ) : null}
    </section>
  );
}

function TripOptionsView({ response }: { response: TripPlanningResponse }) {
  return (
    <section className="trip-results" aria-live="polite">
      <p className="status-note">
        {response.metadata.option_count} options ready for comparison. Ordered by
        estimated trip total.
      </p>
      <p className="source-badge" role="status">
        {response.source.source_mode === "DEMO" ? "Demo travel data" : "Trip source mode"}
        {": "}
        {response.source.source_mode}
      </p>
      {response.trip_options.map((option) => (
        <TripOptionCard key={option.trip_option_id} option={option} />
      ))}
    </section>
  );
}

function TripOptionCard({ option }: { option: TripOption }) {
  return (
    <article className="result-card trip-option-card">
      <div className="trip-option-header">
        <h3>{option.fit_summary.label}</h3>
        <p className="price-tag">
          {option.pricing_summary.currency}{" "}
          {Math.round(option.pricing_summary.estimated_trip_total).toLocaleString()}
        </p>
      </div>
      <p>
        {option.flight.origin.code} - {option.flight.destination.code} | {option.stay_summary.nights}
        -night stay in {option.stay_summary.city}
      </p>
      <div className="trip-option-grid">
        <div>
          <h4>Flight</h4>
          <p>
            {option.flight.airline.name} {option.flight.flight_number}
          </p>
          <p>
            {option.pricing_summary.currency}{" "}
            {Math.round(option.pricing_summary.flight_total).toLocaleString()}
          </p>
        </div>
        <div>
          <h4>Hotel</h4>
          <p>{option.hotel.property_name}</p>
          <p>
            {option.pricing_summary.currency}{" "}
            {Math.round(option.pricing_summary.hotel_total).toLocaleString()}
          </p>
        </div>
      </div>
      <p className="status-note">Estimated trip total includes flight total + hotel stay total.</p>
      <ul>
        {option.explanation.map((line) => (
          <li key={`${option.trip_option_id}-${line}`}>{line}</li>
        ))}
      </ul>
    </article>
  );
}




