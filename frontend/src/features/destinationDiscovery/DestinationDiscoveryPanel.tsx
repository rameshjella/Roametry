import { FormEvent, useMemo, useState } from "react";

import { ApiClientError } from "../../services/apiClient";
import { searchDestinations } from "../../services/destinationDiscoveryApi";
import type {
  DestinationRecord,
  DestinationSearchResponse,
} from "../../types/destinations";

type DiscoveryStatus =
  | "IDLE"
  | "SEARCHING"
  | "SUCCESS"
  | "EMPTY"
  | "UNAVAILABLE"
  | "INVALID_QUERY"
  | "API_ERROR";

type DestinationDiscoveryPanelProps = {
  onPlanDestination: (destination: DestinationRecord) => void;
};

const EXAMPLES = ["Hyderabad", "Paris", "Tokyo", "Goa", "London", "New York"];

export function DestinationDiscoveryPanel({
  onPlanDestination,
}: DestinationDiscoveryPanelProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<DiscoveryStatus>("IDLE");
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState<DestinationSearchResponse | null>(null);
  const [selected, setSelected] = useState<DestinationRecord | null>(null);

  const resultCount = response?.metadata.result_count ?? 0;

  const sourceLine = useMemo(() => {
    if (!response) {
      return "";
    }
    const freshness = response.provenance.freshness.toLowerCase();
    return `Source: ${response.provenance.provider_name} (${freshness})`;
  }, [response]);

  const onSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSelected(null);
    setResponse(null);
    setMessage("");

    const normalizedQuery = query.trim();
    if (normalizedQuery.length < 2) {
      setStatus("INVALID_QUERY");
      setMessage("Enter at least 2 characters to search destinations.");
      return;
    }

    setStatus("SEARCHING");

    try {
      const result = await searchDestinations({ query: normalizedQuery, limit: 8 });
      setResponse(result);
      setMessage(result.message);

      if (result.search_status === "SUCCESS") {
        setStatus("SUCCESS");
        return;
      }
      if (result.search_status === "EMPTY") {
        setStatus("EMPTY");
        return;
      }
      if (result.search_status === "INVALID_QUERY") {
        setStatus("INVALID_QUERY");
        return;
      }

      setStatus("UNAVAILABLE");
    } catch (error) {
      setStatus("API_ERROR");
      setMessage(
        error instanceof ApiClientError
          ? error.message
          : "Destination search is temporarily unavailable."
      );
    }
  };

  const onSelectExample = (value: string) => {
    setQuery(value);
  };

  const onSelectDestination = (destination: DestinationRecord) => {
    setSelected(destination);
  };

  return (
    <section className="surface-card" aria-labelledby="destination-discovery-title">
      <h2 id="destination-discovery-title">Destination Discovery</h2>
      <p className="section-intro">
        Search real places and continue directly into Roametry trip planning.
      </p>

      <form className="preview-form" onSubmit={onSearch} noValidate>
        <div className="field-group full">
          <label htmlFor="destination-search-input">Where do you want to go?</label>
          <input
            id="destination-search-input"
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Try Hyderabad, Paris, Tokyo, Goa, London, or New York"
            autoComplete="off"
          />
          <p className="field-help">
            Destination data comes from a real external provider. Results may be unavailable if
            the provider is down or rate-limited.
          </p>
        </div>
        <button type="submit" className="primary-button" disabled={status === "SEARCHING"}>
          {status === "SEARCHING" ? "Searching destinations..." : "Search destinations"}
        </button>
      </form>

      <div className="destination-example-row" aria-label="Example destination searches">
        {EXAMPLES.map((item) => (
          <button
            key={item}
            type="button"
            className="secondary-button"
            onClick={() => onSelectExample(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {status === "IDLE" ? (
        <p className="status-note" role="status">
          Start by searching for a destination to see real place matches.
        </p>
      ) : null}

      {status === "SEARCHING" ? (
        <p className="status-note" role="status">
          Looking up destination matches...
        </p>
      ) : null}

      {status === "INVALID_QUERY" ? (
        <p className="field-error" role="alert">
          {message}
        </p>
      ) : null}

      {status === "API_ERROR" || status === "UNAVAILABLE" ? (
        <section className="result-card" role="status" aria-live="polite">
          <h3>Destination search unavailable</h3>
          <p>{message || "Destination search is temporarily unavailable. Try again shortly."}</p>
          <p className="status-note">No fallback demo destinations are shown for this state.</p>
        </section>
      ) : null}

      {status === "EMPTY" ? (
        <section className="result-card" role="status" aria-live="polite">
          <h3>No matching destinations</h3>
          <p>{message}</p>
          <p className="status-note">
            Try a broader city or country name, for example "Goa" or "Tokyo".
          </p>
        </section>
      ) : null}

      {status === "SUCCESS" && response ? (
        <section className="trip-results" aria-live="polite">
          <p className="status-note">
            {resultCount} destination result(s). Ordered by provider relevance.
          </p>
          <p className="source-badge" role="status">
            Source mode: {response.provenance.source_mode}
          </p>
          <p className="status-note">{sourceLine}</p>
          {response.provenance.retrieved_at ? (
            <p className="status-note">
              Updated: {new Date(response.provenance.retrieved_at).toLocaleString()}
            </p>
          ) : null}

          {response.results.map((result) => (
            <article key={result.id} className="result-card destination-result-card">
              <h3>{result.name}</h3>
              <p>
                {buildWhereLine(result)}
              </p>
              {result.destination_type ? (
                <p className="status-note">Type: {result.destination_type}</p>
              ) : null}
              <p className="status-note">
                Provider: {result.source} ({result.source_id})
              </p>
              <button
                type="button"
                className="secondary-button"
                onClick={() => onSelectDestination(result)}
              >
                Explore destination
              </button>
            </article>
          ))}
        </section>
      ) : null}

      {selected ? (
        <section className="result-card" aria-live="polite">
          <h3>Selected destination</h3>
          <p>
            <strong>{selected.name}</strong>
          </p>
          <p>{selected.canonical_display_name}</p>
          <p className="status-note">Where: {buildWhereLine(selected)}</p>
          {selected.latitude !== null && selected.longitude !== null ? (
            <p className="status-note">
              Coordinates: {selected.latitude.toFixed(4)}, {selected.longitude.toFixed(4)}
            </p>
          ) : null}
          {selected.destination_type ? (
            <p className="status-note">Type: {selected.destination_type}</p>
          ) : null}
          <p className="status-note">
            Source: {selected.source} ({selected.source_id})
          </p>
          <div className="trip-action-row">
            <button
              type="button"
              className="primary-button"
              onClick={() => onPlanDestination(selected)}
            >
              Plan this destination
            </button>
          </div>
        </section>
      ) : null}
    </section>
  );
}

function buildWhereLine(destination: DestinationRecord): string {
  const parts = [
    destination.city_or_locality,
    destination.region,
    destination.country,
  ].filter((value): value is string => Boolean(value && value.trim()));

  return parts.length > 0 ? parts.join(", ") : destination.canonical_display_name;
}

