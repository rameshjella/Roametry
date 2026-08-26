import { FormEvent, useMemo, useState } from "react";

import { ApiClientError, ValidationApiError } from "../../services/apiClient";
import { searchFlights } from "../../services/flightDiscoveryApi";
import type {
  FlightOption,
  FlightSearchRequest,
  FlightSearchResponse,
  TripType,
} from "../../types/flights";
import type { ValidationMessage } from "../../types/planning";

type FormState = {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  travelers: string;
  tripType: TripType;
};

type UiStatus =
  | "IDLE"
  | "LOADING"
  | "SUCCESS"
  | "EMPTY"
  | "VALIDATION_ERROR"
  | "API_ERROR";

type FlightSort = "PRICE" | "DURATION" | "STOPS" | "EARLIEST" | "LATEST";
type StopsFilter = "ALL" | "NONSTOP" | "ONE_OR_FEWER";

const initialState: FormState = {
  origin: "",
  destination: "",
  departureDate: "",
  returnDate: "",
  travelers: "1",
  tripType: "ROUND_TRIP",
};

export function FlightDiscoveryForm() {
  const [form, setForm] = useState<FormState>(initialState);
  const [status, setStatus] = useState<UiStatus>("IDLE");
  const [response, setResponse] = useState<FlightSearchResponse | null>(null);
  const [validationMessages, setValidationMessages] = useState<ValidationMessage[]>(
    []
  );
  const [apiMessage, setApiMessage] = useState("");
  const [sortBy, setSortBy] = useState<FlightSort>("PRICE");
  const [stopsFilter, setStopsFilter] = useState<StopsFilter>("ALL");
  const [maxPriceInr, setMaxPriceInr] = useState("");

  const isLoading = status === "LOADING";

  const filteredResults = useMemo(() => {
    if (!response) {
      return [] as FlightOption[];
    }

    const maxPrice = Number(maxPriceInr);
    const hasPriceCap = Number.isFinite(maxPrice) && maxPrice > 0;

    const constrained = response.results.filter((option) => {
      if (stopsFilter === "NONSTOP" && option.stops !== 0) {
        return false;
      }
      if (stopsFilter === "ONE_OR_FEWER" && option.stops > 1) {
        return false;
      }
      if (hasPriceCap && option.price.currency === "INR" && option.price.amount > maxPrice) {
        return false;
      }
      return true;
    });

    const sorted = [...constrained];
    sorted.sort((left, right) => {
      if (sortBy === "PRICE") {
        return left.price.amount - right.price.amount || left.option_id.localeCompare(right.option_id);
      }
      if (sortBy === "DURATION") {
        return left.duration_minutes - right.duration_minutes || left.option_id.localeCompare(right.option_id);
      }
      if (sortBy === "STOPS") {
        return left.stops - right.stops || left.option_id.localeCompare(right.option_id);
      }
      const leftTime = new Date(left.departure_time).getTime();
      const rightTime = new Date(right.departure_time).getTime();
      if (sortBy === "EARLIEST") {
        return leftTime - rightTime || left.option_id.localeCompare(right.option_id);
      }
      return rightTime - leftTime || left.option_id.localeCompare(right.option_id);
    });

    return sorted;
  }, [maxPriceInr, response, sortBy, stopsFilter]);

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

    const payload: FlightSearchRequest = {
      origin: form.origin,
      destination: form.destination,
      departure_date: form.departureDate,
      return_date: form.tripType === "ROUND_TRIP" ? form.returnDate || null : null,
      travelers: Number(form.travelers),
      trip_type: form.tripType,
    };

    try {
      const result = await searchFlights(payload);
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
        setApiMessage("Unable to connect to Roametry flight service.");
      }
      setStatus("API_ERROR");
    }
  };

  return (
    <section className="surface-card" aria-labelledby="flight-discovery-title">
      <h2 id="flight-discovery-title">Flight Discovery</h2>
      <p className="section-intro">
        Search flights with explicit source provenance and realistic fields from configured providers.
      </p>

      <form className="preview-form" onSubmit={onSubmit} noValidate>
        <div className="field-group">
          <label htmlFor="trip-type">Trip type</label>
          <select
            id="trip-type"
            value={form.tripType}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                tripType: event.target.value as TripType,
              }))
            }
          >
            <option value="ROUND_TRIP">Round-trip</option>
            <option value="ONE_WAY">One-way</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="travelers-count">Traveler count</label>
          <input
            id="travelers-count"
            type="number"
            min={1}
            max={9}
            value={form.travelers}
            onChange={(event) =>
              setForm((current) => ({ ...current, travelers: event.target.value }))
            }
            aria-invalid={Boolean(messageMap.travelers)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="origin-input">Flight origin</label>
          <input
            id="origin-input"
            type="text"
            placeholder="e.g., BLR"
            value={form.origin}
            onChange={(event) =>
              setForm((current) => ({ ...current, origin: event.target.value }))
            }
            aria-invalid={Boolean(messageMap.origin)}
            aria-describedby={messageMap.origin ? "origin-error" : undefined}
            required
          />
          {messageMap.origin ? (
            <p id="origin-error" className="field-error">
              {messageMap.origin}
            </p>
          ) : null}
        </div>

        <div className="field-group">
          <label htmlFor="destination-input">Flight destination</label>
          <input
            id="destination-input"
            type="text"
            placeholder="e.g., DEL"
            value={form.destination}
            onChange={(event) =>
              setForm((current) => ({ ...current, destination: event.target.value }))
            }
            aria-invalid={Boolean(messageMap.destination)}
            aria-describedby={
              messageMap.destination ? "destination-input-error" : undefined
            }
            required
          />
          {messageMap.destination ? (
            <p id="destination-input-error" className="field-error">
              {messageMap.destination}
            </p>
          ) : null}
        </div>

        <div className="field-group">
          <label htmlFor="departure-date">Departure date</label>
          <input
            id="departure-date"
            type="date"
            value={form.departureDate}
            onChange={(event) =>
              setForm((current) => ({ ...current, departureDate: event.target.value }))
            }
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="return-date">Return date</label>
          <input
            id="return-date"
            type="date"
            value={form.returnDate}
            onChange={(event) =>
              setForm((current) => ({ ...current, returnDate: event.target.value }))
            }
            disabled={form.tripType !== "ROUND_TRIP"}
            aria-invalid={Boolean(messageMap.return_date)}
            aria-describedby={messageMap.return_date ? "return-date-error" : undefined}
            required={form.tripType === "ROUND_TRIP"}
          />
          {messageMap.return_date ? (
            <p id="return-date-error" className="field-error">
              {messageMap.return_date}
            </p>
          ) : null}
        </div>

        <button type="submit" className="primary-button" disabled={isLoading}>
          {isLoading ? "Exploring flight options..." : "Search Flights"}
        </button>
      </form>

      {status === "LOADING" ? (
        <p className="status-note" role="status">
          Searching flights... preparing normalized options...
        </p>
      ) : null}

      {status === "SUCCESS" && response ? (
        <section className="flight-results" aria-live="polite">
          <div className="trip-option-grid">
            <div className="field-group">
              <label htmlFor="flight-sort">Sort flights</label>
              <select
                id="flight-sort"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as FlightSort)}
              >
                <option value="PRICE">Lowest price</option>
                <option value="DURATION">Shortest duration</option>
                <option value="STOPS">Fewest stops</option>
                <option value="EARLIEST">Earliest departure</option>
                <option value="LATEST">Latest departure</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="flight-stops-filter">Stops</label>
              <select
                id="flight-stops-filter"
                value={stopsFilter}
                onChange={(event) => setStopsFilter(event.target.value as StopsFilter)}
              >
                <option value="ALL">All</option>
                <option value="NONSTOP">Nonstop only</option>
                <option value="ONE_OR_FEWER">One stop or fewer</option>
              </select>
            </div>
            <div className="field-group">
              <label htmlFor="flight-max-price">Maximum price in INR (optional)</label>
              <input
                id="flight-max-price"
                type="number"
                min={1}
                value={maxPriceInr}
                onChange={(event) => setMaxPriceInr(event.target.value)}
                placeholder="e.g., 15000"
              />
            </div>
          </div>
          <p className="status-note">
            {filteredResults.length} of {response.metadata.result_count} option(s) shown.
          </p>
          <SourceBadge
            mode={response.source.source_mode}
            providerName={response.source.provider_name}
            retrievedAt={response.source.retrieved_at}
          />
          {response.warnings.length > 0 ? (
            <p className="status-note">{response.warnings.join(" ")}</p>
          ) : null}
          {filteredResults.map((option) => (
            <FlightResultCard key={option.option_id} option={option} />
          ))}
          {filteredResults.length === 0 ? (
            <p className="status-note">
              No flights match the active filters. Try removing stop or price limits.
            </p>
          ) : null}
        </section>
      ) : null}

      {status === "EMPTY" && response ? (
        <section className="result-card" role="status">
          <h3>No flight options found</h3>
          <p>We could not find flights matching this route and date combination in the current source.</p>
          <p>What to change: try nearby airports, adjust dates, or switch trip type.</p>
          <SourceBadge
            mode={response.source.source_mode}
            providerName={response.source.provider_name}
            retrievedAt={response.source.retrieved_at}
          />
        </section>
      ) : null}

      {status === "VALIDATION_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Please review your flight search</h3>
          <ul>
            {validationMessages.map((item) => (
              <li key={`${item.field}-${item.code}`}>{item.message}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "API_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Flight search is unavailable</h3>
          <p>{apiMessage || "Please retry in a moment."}</p>
          <p className="status-note">Your flight inputs are still available on this form.</p>
        </section>
      ) : null}
    </section>
  );
}

function FlightResultCard({ option }: { option: FlightOption }) {
  const stopLabel = option.stops === 0 ? "Non-stop" : `${option.stops} stop(s)`;
  const tradeoff =
    option.fit_hints.schedule_quality_hint === "early"
      ? "Early schedule may require a faster start to your day."
      : option.fit_hints.schedule_quality_hint === "late"
        ? "Later schedule can reduce early departures but may arrive later."
        : "Schedule is balanced for typical daytime travel.";

  return (
    <article className="result-card flight-card">
      <p className="status-note result-recommendation-label">{option.fit_hints.price_rank_hint.toUpperCase()} value signal</p>
      <div className="flight-card-header">
        <h3>{option.airline.name} {option.flight_number}</h3>
        <p className="price-tag">
          {option.price.currency} {Math.round(option.price.amount).toLocaleString()}
        </p>
      </div>
      <p>
        {option.origin.code} {" -> "} {option.destination.code}
      </p>
      <p>{stopLabel} · {option.duration_text}</p>
      <p>{formatDateTime(option.departure_time)} to {formatDateTime(option.arrival_time)}</p>
      <p className="status-note">Strong for: {option.fit_hints.price_rank_hint} fare + {option.fit_hints.schedule_quality_hint} schedule.</p>
      <p className="status-note">Trade-off: {tradeoff}</p>
      <p className="status-note">Baggage: {option.baggage}</p>
    </article>
  );
}

function SourceBadge({
  mode,
  providerName,
  retrievedAt,
}: {
  mode: "DEMO" | "LIVE" | "SANDBOX";
  providerName: string;
  retrievedAt: string | null;
}) {
  const label =
    mode === "DEMO"
      ? "Demo flight data"
      : mode === "SANDBOX"
        ? "Sandbox/Test flight data"
        : "Live flight data";

  return (
    <p className="source-badge" role="status">
      {label} - {providerName}
      {retrievedAt ? ` - Retrieved ${formatDateTime(retrievedAt)}` : ""}
    </p>
  );
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}



