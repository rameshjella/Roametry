import { FormEvent, useMemo, useState } from "react";

import { ApiClientError, ValidationApiError } from "../../services/apiClient";
import { planMultiCityJourney } from "../../services/tripPlanningApi";
import type { ValidationMessage } from "../../types/planning";
import type {
  MultiCityPlanningResponse,
  MultiCityPriority,
  MultiCityTripRequest,
} from "../../types/trips";

type UiStatus =
  | "IDLE"
  | "LOADING"
  | "SUCCESS"
  | "PARTIAL_SUCCESS"
  | "EMPTY"
  | "VALIDATION_ERROR"
  | "API_ERROR";

type LegInput = {
  origin: string;
  destination: string;
  departureDate: string;
};

type StayInput = {
  destination: string;
  checkInDate: string;
  checkOutDate: string;
};

const initialLegs: LegInput[] = [
  { origin: "HYD", destination: "DEL", departureDate: "" },
  { origin: "DEL", destination: "GOI", departureDate: "" },
];

const initialStays: StayInput[] = [
  { destination: "DEL", checkInDate: "", checkOutDate: "" },
  { destination: "GOI", checkInDate: "", checkOutDate: "" },
];

export function MultiCityPlanningForm() {
  const [legs, setLegs] = useState<LegInput[]>(initialLegs);
  const [stays, setStays] = useState<StayInput[]>(initialStays);
  const [travelers, setTravelers] = useState("2");
  const [rooms, setRooms] = useState("1");
  const [priority, setPriority] = useState<MultiCityPriority>("BALANCED");
  const [budgetLimit, setBudgetLimit] = useState("");

  const [status, setStatus] = useState<UiStatus>("IDLE");
  const [response, setResponse] = useState<MultiCityPlanningResponse | null>(null);
  const [validationMessages, setValidationMessages] = useState<ValidationMessage[]>([]);
  const [apiMessage, setApiMessage] = useState("");

  const messageMap = useMemo(() => {
    return validationMessages.reduce<Record<string, string>>((acc, message) => {
      if (!acc[message.field]) {
        acc[message.field] = message.message;
      }
      return acc;
    }, {});
  }, [validationMessages]);

  const onAddStop = () => {
    setLegs((current) => {
      const lastDestination = current[current.length - 1]?.destination || "";
      return [
        ...current,
        { origin: lastDestination, destination: "", departureDate: "" },
      ];
    });

    setStays((current) => [...current, { destination: "", checkInDate: "", checkOutDate: "" }]);
  };

  const onRemoveStop = (index: number) => {
    if (legs.length <= 2) {
      return;
    }
    setLegs((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setStays((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus("LOADING");
    setValidationMessages([]);
    setApiMessage("");
    setResponse(null);

    const payload: MultiCityTripRequest = {
      travelers: Number(travelers),
      rooms: Number(rooms),
      trip_type: "ONE_WAY",
      priority,
      budget_limit: budgetLimit ? Number(budgetLimit) : null,
      legs: legs.map((item, index) => ({
        sequence: index + 1,
        origin: item.origin,
        destination: item.destination,
        departure_date: item.departureDate,
      })),
      stays: stays.map((item, index) => ({
        sequence: index + 1,
        destination: item.destination,
        check_in_date: item.checkInDate,
        check_out_date: item.checkOutDate,
        travelers: null,
        rooms: null,
      })),
    };

    try {
      const result = await planMultiCityJourney(payload);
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
          : "Unable to plan a multi-city journey right now."
      );
      setStatus("API_ERROR");
    }
  };

  return (
    <section className="surface-card" aria-labelledby="multi-city-planning-title">
      <h2 id="multi-city-planning-title">Multi-City Journey Planner</h2>
      <p className="section-intro">
        Design one coherent journey across multiple cities, then compare deterministic
        flight + stay combinations end to end.
      </p>

      <form className="preview-form" onSubmit={onSubmit} noValidate>
        <div className="field-group full">
          <h3 className="journey-heading">Journey legs</h3>
          <div className="journey-legs-list">
            {legs.map((leg, index) => (
              <article key={`leg-${index}`} className="journey-leg-card">
                <p className="status-note">Leg {index + 1}</p>
                <div className="journey-leg-grid">
                  <div className="field-group">
                    <label htmlFor={`leg-origin-${index}`}>Origin</label>
                    <input
                      id={`leg-origin-${index}`}
                      type="text"
                      value={leg.origin}
                      onChange={(event) =>
                        setLegs((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, origin: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor={`leg-destination-${index}`}>Destination</label>
                    <input
                      id={`leg-destination-${index}`}
                      type="text"
                      value={leg.destination}
                      onChange={(event) => {
                        const nextDestination = event.target.value;
                        setLegs((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, destination: nextDestination }
                              : item
                          )
                        );
                        setStays((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, destination: nextDestination }
                              : item
                          )
                        );
                      }}
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor={`leg-date-${index}`}>Leg departure date</label>
                    <input
                      id={`leg-date-${index}`}
                      type="date"
                      value={leg.departureDate}
                      onChange={(event) =>
                        setLegs((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, departureDate: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => onRemoveStop(index)}
                  disabled={legs.length <= 2}
                  aria-label={`Remove leg ${index + 1}`}
                >
                  Remove stop
                </button>
              </article>
            ))}
          </div>
          <button type="button" className="secondary-button" onClick={onAddStop}>
            Add another stop
          </button>
        </div>

        <div className="field-group full">
          <h3 className="journey-heading">Destination stays</h3>
          <div className="journey-stays-list">
            {stays.map((stay, index) => (
              <article key={`stay-${index}`} className="journey-leg-card">
                <p className="status-note">Stay {index + 1}</p>
                <div className="journey-leg-grid">
                  <div className="field-group">
                    <label htmlFor={`stay-destination-${index}`}>Destination</label>
                    <input
                      id={`stay-destination-${index}`}
                      type="text"
                      value={stay.destination}
                      onChange={(event) =>
                        setStays((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, destination: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor={`stay-checkin-${index}`}>Check-in</label>
                    <input
                      id={`stay-checkin-${index}`}
                      type="date"
                      value={stay.checkInDate}
                      onChange={(event) =>
                        setStays((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, checkInDate: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor={`stay-checkout-${index}`}>Check-out</label>
                    <input
                      id={`stay-checkout-${index}`}
                      type="date"
                      value={stay.checkOutDate}
                      onChange={(event) =>
                        setStays((current) =>
                          current.map((item, itemIndex) =>
                            itemIndex === index
                              ? { ...item, checkOutDate: event.target.value }
                              : item
                          )
                        )
                      }
                      required
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="field-group">
          <label htmlFor="multi-city-travelers">Journey travelers</label>
          <input
            id="multi-city-travelers"
            type="number"
            min={1}
            max={9}
            value={travelers}
            onChange={(event) => setTravelers(event.target.value)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="multi-city-rooms">Journey rooms</label>
          <input
            id="multi-city-rooms"
            type="number"
            min={1}
            max={4}
            value={rooms}
            onChange={(event) => setRooms(event.target.value)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="multi-city-priority">Journey priority</label>
          <select
            id="multi-city-priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as MultiCityPriority)}
          >
            <option value="LOWEST_COST">Lowest Cost</option>
            <option value="BALANCED">Balanced</option>
            <option value="COMFORT">Comfort</option>
            <option value="BEST_VALUE">Best Value</option>
          </select>
        </div>

        <div className="field-group">
          <label htmlFor="multi-city-budget">Budget limit (optional, INR)</label>
          <input
            id="multi-city-budget"
            type="number"
            min={1}
            value={budgetLimit}
            onChange={(event) => setBudgetLimit(event.target.value)}
            placeholder="Optional"
          />
        </div>

        <button type="submit" className="primary-button" disabled={status === "LOADING"}>
          {status === "LOADING" ? "Planning your journey..." : "Plan Journey"}
        </button>
      </form>

      {status === "LOADING" ? (
        <p className="status-note" role="status">
          Planning your multi-city journey...
        </p>
      ) : null}

      {status === "SUCCESS" && response ? <MultiCityResults response={response} /> : null}

      {status === "PARTIAL_SUCCESS" && response ? (
        <section className="result-card" role="status" aria-live="polite">
          <h3>Partial multi-city results</h3>
          <p>Some legs or stays returned no usable results, so complete journeys are limited.</p>
          <ul>
            {response.domain_outcomes.map((item) => (
              <li key={`${item.scope}-${item.sequence}-${item.domain}`}>
                {item.scope} {item.sequence} ({item.domain}): {item.message}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "EMPTY" && response ? (
        <section className="result-card" role="status" aria-live="polite">
          <h3>No complete journey options found</h3>
          <p>
            At least one leg or stay has no compatible options. Adjust dates or city sequence
            and try again.
          </p>
          <ul>
            {response.domain_outcomes.map((item) => (
              <li key={`${item.scope}-${item.sequence}-${item.domain}`}>
                {item.scope} {item.sequence} ({item.domain}): {item.message}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "VALIDATION_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Please fix your journey details</h3>
          <ul>
            {validationMessages.map((item) => (
              <li key={`${item.field}-${item.code}`}>{item.message}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "API_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Multi-city planning is unavailable</h3>
          <p>{apiMessage || "Please retry in a moment."}</p>
        </section>
      ) : null}

      {Object.keys(messageMap).length > 0 ? (
        <p className="status-note" role="status">
          Validation issues were found in your multi-city request.
        </p>
      ) : null}
    </section>
  );
}

function MultiCityResults({ response }: { response: MultiCityPlanningResponse }) {
  return (
    <section className="trip-results" aria-live="polite">
      <p className="status-note">
        {response.metadata.option_count} journey option(s). Bounded by top {response.metadata.max_flights_per_leg} flights per leg and top {response.metadata.max_hotels_per_stay} hotels per stay.
      </p>
      <p className="source-badge" role="status">
        Demo travel data: {response.source.source_mode}
      </p>

      {response.trip_options.map((option) => (
        <article key={option.multi_city_option_id} className="result-card trip-option-card">
          <div className="trip-option-header">
            <h3>{option.fit_summary.label}</h3>
            <p className="price-tag">
              INR {Math.round(option.pricing_summary.estimated_trip_total).toLocaleString()}
            </p>
          </div>
          <p>{option.route}</p>
          <div className="trip-option-grid">
            <div>
              <h4>Transportation</h4>
              <p>INR {Math.round(option.pricing_summary.flight_total).toLocaleString()}</p>
              <p>{option.legs.length} leg(s)</p>
            </div>
            <div>
              <h4>Accommodation</h4>
              <p>INR {Math.round(option.pricing_summary.hotel_total).toLocaleString()}</p>
              <p>{option.stays.length} stay(s)</p>
            </div>
          </div>
          <details>
            <summary>Journey details</summary>
            <ul>
              {option.legs.map((leg) => (
                <li key={`${option.multi_city_option_id}-leg-${leg.sequence}`}>
                  Leg {leg.sequence}: {leg.origin_airport_code} - {leg.destination_airport_code} | {leg.flight.airline.name} {leg.flight.flight_number} | {leg.flight.duration_text} | {leg.flight.stops} stop(s)
                </li>
              ))}
            </ul>
            <ul>
              {option.stays.map((stay) => (
                <li key={`${option.multi_city_option_id}-stay-${stay.sequence}`}>
                  Stay {stay.sequence}: {stay.destination_city} | {stay.hotel.property_name} | {stay.check_in_date} to {stay.check_out_date}
                </li>
              ))}
            </ul>
          </details>
          <ul>
            {option.explanation.map((line) => (
              <li key={`${option.multi_city_option_id}-${line}`}>{line}</li>
            ))}
          </ul>
          <p className="status-note">Provenance: {option.source.trip_source_mode}</p>
        </article>
      ))}
    </section>
  );
}

