import { FormEvent, useMemo, useState } from "react";

import { ApiClientError, ValidationApiError } from "../../services/apiClient";
import { searchHotels } from "../../services/hotelDiscoveryApi";
import type {
  HotelOption,
  HotelSearchRequest,
  HotelSearchResponse,
} from "../../types/hotels";
import type { ValidationMessage } from "../../types/planning";

type FormState = {
  destination: string;
  checkInDate: string;
  checkOutDate: string;
  guests: string;
  rooms: string;
};

type UiStatus =
  | "IDLE"
  | "LOADING"
  | "SUCCESS"
  | "EMPTY"
  | "VALIDATION_ERROR"
  | "API_ERROR";

const initialState: FormState = {
  destination: "",
  checkInDate: "",
  checkOutDate: "",
  guests: "2",
  rooms: "1",
};

export function HotelDiscoveryForm() {
  const [form, setForm] = useState<FormState>(initialState);
  const [status, setStatus] = useState<UiStatus>("IDLE");
  const [response, setResponse] = useState<HotelSearchResponse | null>(null);
  const [validationMessages, setValidationMessages] = useState<ValidationMessage[]>(
    []
  );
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
    setResponse(null);
    setValidationMessages([]);
    setApiMessage("");

    const payload: HotelSearchRequest = {
      destination: form.destination,
      check_in_date: form.checkInDate,
      check_out_date: form.checkOutDate,
      guests: Number(form.guests),
      rooms: Number(form.rooms),
    };

    try {
      const result = await searchHotels(payload);
      setResponse(result);
      setStatus(result.results.length > 0 ? "SUCCESS" : "EMPTY");
    } catch (error) {
      if (error instanceof ValidationApiError) {
        setValidationMessages(
          error.details.map((item) => ({ ...item, severity: "error" }))
        );
        setStatus("VALIDATION_ERROR");
        return;
      }

      if (error instanceof ApiClientError) {
        setApiMessage(error.message);
      } else {
        setApiMessage("Unable to connect to Roametry hotel service.");
      }
      setStatus("API_ERROR");
    }
  };

  return (
    <section className="surface-card" aria-labelledby="hotel-discovery-title">
      <h2 id="hotel-discovery-title">Hotel Discovery</h2>
      <p className="section-intro">
        Explore stays with transparent demo provenance, nightly pricing, and
        total-stay cost clarity.
      </p>

      <form className="preview-form" onSubmit={onSubmit} noValidate>
        <div className="field-group full">
          <label htmlFor="hotel-destination">Hotel destination</label>
          <input
            id="hotel-destination"
            type="text"
            value={form.destination}
            onChange={(event) =>
              setForm((current) => ({ ...current, destination: event.target.value }))
            }
            placeholder="e.g., Goa"
            aria-invalid={Boolean(messageMap.destination)}
            aria-describedby={
              messageMap.destination ? "hotel-destination-error" : undefined
            }
            required
          />
          {messageMap.destination ? (
            <p id="hotel-destination-error" className="field-error">
              {messageMap.destination}
            </p>
          ) : null}
        </div>

        <div className="field-group">
          <label htmlFor="hotel-check-in">Check-in date</label>
          <input
            id="hotel-check-in"
            type="date"
            value={form.checkInDate}
            onChange={(event) =>
              setForm((current) => ({ ...current, checkInDate: event.target.value }))
            }
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="hotel-check-out">Check-out date</label>
          <input
            id="hotel-check-out"
            type="date"
            value={form.checkOutDate}
            onChange={(event) =>
              setForm((current) => ({ ...current, checkOutDate: event.target.value }))
            }
            aria-invalid={Boolean(messageMap.check_out_date)}
            aria-describedby={
              messageMap.check_out_date ? "hotel-check-out-error" : undefined
            }
            required
          />
          {messageMap.check_out_date ? (
            <p id="hotel-check-out-error" className="field-error">
              {messageMap.check_out_date}
            </p>
          ) : null}
        </div>

        <div className="field-group">
          <label htmlFor="hotel-guests">Guests</label>
          <input
            id="hotel-guests"
            type="number"
            min={1}
            max={8}
            value={form.guests}
            onChange={(event) =>
              setForm((current) => ({ ...current, guests: event.target.value }))
            }
            aria-invalid={Boolean(messageMap.guests)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="hotel-rooms">Rooms</label>
          <input
            id="hotel-rooms"
            type="number"
            min={1}
            max={4}
            value={form.rooms}
            onChange={(event) =>
              setForm((current) => ({ ...current, rooms: event.target.value }))
            }
            aria-invalid={Boolean(messageMap.rooms)}
            required
          />
        </div>

        <button type="submit" className="primary-button" disabled={isLoading}>
          {isLoading ? "Exploring stays for your trip..." : "Search Stays"}
        </button>
      </form>

      {status === "LOADING" ? (
        <p className="status-note" role="status">
          Exploring stays for your trip...
        </p>
      ) : null}

      {status === "SUCCESS" && response ? (
        <section className="hotel-results" aria-live="polite">
          <p className="status-note">
            {response.metadata.result_count} stays sorted by total price, rating, and
            location convenience.
          </p>
          <SourceBadge
            mode={response.source.source_mode}
            providerName={response.source.provider_name}
          />
          {response.warnings.length > 0 ? (
            <p className="status-note">{response.warnings.join(" ")}</p>
          ) : null}
          {response.results.map((option) => (
            <HotelResultCard key={option.option_id} option={option} />
          ))}
        </section>
      ) : null}

      {status === "EMPTY" && response ? (
        <section className="result-card" role="status">
          <h3>No hotel options found</h3>
          <p>We could not find stays matching this destination and date window in the current source.</p>
          <p>What to change: try nearby areas, adjust stay dates, or reduce room/guest constraints.</p>
          <SourceBadge
            mode={response.source.source_mode}
            providerName={response.source.provider_name}
          />
        </section>
      ) : null}

      {status === "VALIDATION_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Please review your stay details</h3>
          <ul>
            {validationMessages.map((message) => (
              <li key={`${message.field}-${message.code}`}>{message.message}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "API_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Hotel search is unavailable</h3>
          <p>{apiMessage || "Please retry in a moment."}</p>
          <p className="status-note">Your stay inputs are still available on this form.</p>
        </section>
      ) : null}
    </section>
  );
}

function HotelResultCard({ option }: { option: HotelOption }) {
  const tradeoff =
    option.location.distance_from_center_km > 2
      ? "Lower central access compared with closer options."
      : "More central location may come with higher nightly price.";

  return (
    <article className="result-card hotel-card">
      <div className="hotel-visual" aria-hidden="true">
        <span>{option.category}</span>
      </div>
      <div className="hotel-content">
        <p className="status-note result-recommendation-label">{option.fit_hints.value_hint}</p>
        <div className="hotel-header">
          <h3>{option.property_name}</h3>
          <p className="price-tag">
            {option.price.currency} {Math.round(option.price.nightly_price).toLocaleString()} / night
          </p>
        </div>
        <p>{option.location.city} · {option.location.area} · {option.demo_rating.toFixed(1)} demo rating</p>
        <p>
          {option.room_type} - {option.guests} guests - {option.rooms} room
          {option.rooms > 1 ? "s" : ""}
        </p>
        <p>
          {option.price.nights} nights - Total {option.price.currency}{" "}
          {Math.round(option.price.total_stay_price).toLocaleString()}
        </p>
        <p>{option.amenities.join(" - ")}</p>
        <p className="status-note">Why: {option.fit_hints.location_convenience_hint}. {option.fit_hints.amenity_match_hint}.</p>
        <p className="status-note">Trade-off: {tradeoff}</p>
        <p className="status-note">
          Provenance: deterministic demo stay data.
        </p>
      </div>
    </article>
  );
}

function SourceBadge({
  mode,
  providerName,
}: {
  mode: "DEMO" | "LIVE";
  providerName: string;
}) {
  return (
    <p className="source-badge" role="status">
      {mode === "DEMO" ? "Demo hotel data" : "Live hotel data"} - {providerName}
    </p>
  );
}

