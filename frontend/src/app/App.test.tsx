import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { App } from "./App";

const successHotelPayload = {
  slice: "BUILD-05_HOTEL_DISCOVERY",
  request: {
    destination: "Goa",
    check_in_date: "2026-11-10",
    check_out_date: "2026-11-13",
    guests: 2,
    rooms: 1,
  },
  results: [
    {
      option_id: "DEMO-GOA-1",
      property_name: "Azure Coast Retreat",
      category: "4-star",
      demo_rating: 4.4,
      room_type: "Sea View Room",
      location: { city: "Goa", area: "Candolim", distance_from_center_km: 1.6 },
      check_in_date: "2026-11-10",
      check_out_date: "2026-11-13",
      guests: 2,
      rooms: 1,
      max_guests_per_room: 2,
      amenities: ["Wi-Fi", "Breakfast", "Pool"],
      price: { nightly_price: 6400, total_stay_price: 19200, nights: 3, currency: "INR" },
      fit_hints: {
        value_hint: "Good value",
        location_convenience_hint: "Convenient location",
        amenity_match_hint: "Amenity-rich stay",
        stay_value_hint: "Good for short stays",
      },
    },
  ],
  metadata: {
    result_count: 1,
    sort_strategy: ["total_stay_price_asc", "demo_rating_desc", "distance_asc"],
    generated_at: "2026-08-25T14:00:00",
  },
  source: {
    source_mode: "DEMO",
    provider_id: "demo_hotel_provider",
    provider_name: "Roametry Demo Hotels",
  },
  warnings: ["Demo mode is active. Hotel options are deterministic sample data."],
};

const successFlightPayload = {
  slice: "BUILD-04_FLIGHT_DISCOVERY",
  request: {
    origin: "BLR",
    destination: "DEL",
    departure_date: "2026-10-10",
    return_date: "2026-10-14",
    travelers: 2,
    trip_type: "ROUND_TRIP",
  },
  results: [
    {
      option_id: "DEMO-BLR-DEL-1",
      airline: { code: "6E", name: "IndiGo" },
      flight_number: "6E 214",
      origin: { code: "BLR", city: "Bengaluru", name: "Kempegowda International Airport" },
      destination: {
        code: "DEL",
        city: "Delhi",
        name: "Indira Gandhi International Airport",
      },
      departure_time: "2026-10-10T07:10:00",
      arrival_time: "2026-10-10T09:55:00",
      duration_minutes: 165,
      duration_text: "2h 45m",
      stops: 0,
      cabin_class: "Economy",
      baggage: "Cabin 7kg included",
      price: { amount: 8450, currency: "INR" },
      segments: [],
      fit_hints: {
        price_rank_hint: "low",
        duration_minutes: 165,
        stops: 0,
        schedule_quality_hint: "early",
      },
    },
  ],
  metadata: {
    result_count: 1,
    sort_strategy: ["price_asc", "duration_minutes_asc", "stops_asc"],
    generated_at: "2026-08-25T14:00:00",
  },
  source: {
    source_mode: "DEMO",
    provider_id: "demo_flight_provider",
    provider_name: "Roametry Demo Flights",
  },
  warnings: ["Demo mode is active. Flight options are deterministic sample data."],
};

const successTripPayload = {
  slice: "BUILD-06_TRIP_PLANNING",
  planning_status: "COMPLETE",
  request: {
    origin: "HYD",
    destination: "GOI",
    departure_date: "2026-12-10",
    return_date: "2026-12-13",
    travelers: 2,
    rooms: 1,
    trip_type: "ROUND_TRIP",
    origin_airport_code: "HYD",
    destination_airport_code: "GOI",
    destination_city: "Goa",
  },
  summary: {
    route: "HYD -> Goa",
    departure_date: "2026-12-10",
    return_date: "2026-12-13",
    nights: 3,
    travelers: 2,
    rooms: 1,
  },
  trip_options: [
    {
      trip_option_id: "TRIP-DEMO-HYD-GOI-1-DEMO-GOA-2",
      flight: successFlightPayload.results[0],
      hotel: successHotelPayload.results[0],
      stay_summary: {
        city: "Goa",
        nights: 3,
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-13",
      },
      pricing_summary: {
        flight_total: 8450,
        hotel_total: 19200,
        estimated_trip_total: 27650,
        currency: "INR",
        notes: ["Estimated trip total = flight total + hotel total stay price."],
      },
      fit_summary: {
        label: "VALUE",
        reasons: ["Strong flight value", "Good hotel value"],
      },
      explanation: [
        "Strong flight value",
        "Good hotel value",
        "Fits 3-night stay window",
      ],
      source: {
        flight_source: "DEMO",
        hotel_source: "DEMO",
        trip_source_mode: "DEMO",
      },
    },
  ],
  metadata: {
    option_count: 1,
    option_limit: 5,
    ordering_strategy: ["estimated_trip_total_asc"],
    combination_strategy: "bounded",
    generated_at: "2026-08-25T14:00:00",
  },
  source: {
    source_mode: "DEMO",
    flight_source: successFlightPayload.source,
    hotel_source: successHotelPayload.source,
  },
  domain_outcomes: [
    { domain: "flight", status: "SUCCESS", result_count: 1, message: "Flight options available." },
    { domain: "hotel", status: "SUCCESS", result_count: 1, message: "Hotel options available." },
  ],
  warnings: [],
};

const multiTripPayload = {
  ...successTripPayload,
  trip_options: [
    successTripPayload.trip_options[0],
    {
      ...successTripPayload.trip_options[0],
      trip_option_id: "TRIP-DEMO-HYD-GOI-2-DEMO-GOA-1",
      pricing_summary: {
        ...successTripPayload.trip_options[0].pricing_summary,
        flight_total: 9300,
        hotel_total: 19200,
        estimated_trip_total: 28500,
      },
      fit_summary: { label: "BALANCED", reasons: ["Balanced flight and stay trade-off"] },
    },
    {
      ...successTripPayload.trip_options[0],
      trip_option_id: "TRIP-DEMO-HYD-GOI-3-DEMO-GOA-3",
      pricing_summary: {
        ...successTripPayload.trip_options[0].pricing_summary,
        flight_total: 10400,
        hotel_total: 23600,
        estimated_trip_total: 34000,
      },
      fit_summary: { label: "COMFORT", reasons: ["High-rated stay", "Non-stop flight"] },
    },
    {
      ...successTripPayload.trip_options[0],
      trip_option_id: "TRIP-DEMO-HYD-GOI-4-DEMO-GOA-4",
      pricing_summary: {
        ...successTripPayload.trip_options[0].pricing_summary,
        flight_total: 8800,
        hotel_total: 20400,
        estimated_trip_total: 29200,
      },
      fit_summary: { label: "VALUE", reasons: ["Strong flight value", "Good hotel value"] },
    },
  ],
  metadata: {
    ...successTripPayload.metadata,
    option_count: 4,
  },
};

const scenarioPayload = {
  slice: "BUILD-07_TRIP_SCENARIO",
  scenario: {
    travelers: 3,
    rooms: 2,
    budget_limit: null,
    priority: "BALANCED",
  },
  selected_option_ids: [successTripPayload.trip_options[0].trip_option_id],
  original: successTripPayload,
  adjusted: {
    ...successTripPayload,
    trip_options: [
      {
        ...successTripPayload.trip_options[0],
        pricing_summary: {
          ...successTripPayload.trip_options[0].pricing_summary,
          flight_total: 8900,
          hotel_total: 25200,
          estimated_trip_total: 34100,
        },
      },
    ],
  },
  option_deltas: [
    {
      trip_option_id: successTripPayload.trip_options[0].trip_option_id,
      original_rank: 1,
      adjusted_rank: 1,
      original_total: 27650,
      adjusted_total: 34100,
      absolute_total_change: 6450,
      percent_total_change: 23.33,
      original_fit: "VALUE",
      adjusted_fit: "VALUE",
      changed: true,
      change_reasons: [
        "Trip total increased by INR 6,450.",
        "Hotel total changed because room count changed.",
      ],
    },
  ],
  decision_signals: {
    lowest_total_option_id: successTripPayload.trip_options[0].trip_option_id,
    shortest_flight_option_id: successTripPayload.trip_options[0].trip_option_id,
    fewest_stops_option_id: successTripPayload.trip_options[0].trip_option_id,
    lowest_hotel_cost_option_id: successTripPayload.trip_options[0].trip_option_id,
    comfort_option_id: successTripPayload.trip_options[0].trip_option_id,
  },
  warnings: [],
};

const successMultiCityPayload = {
  slice: "BUILD-11_MULTI_CITY_PLANNING",
  planning_status: "COMPLETE",
  request: {
    travelers: 2,
    rooms: 1,
    trip_type: "ONE_WAY",
    priority: "BALANCED",
    budget_limit: null,
    legs: [
      {
        sequence: 1,
        origin: "HYD",
        destination: "DEL",
        departure_date: "2026-12-10",
        origin_airport_code: "HYD",
        destination_airport_code: "DEL",
        destination_city: "Delhi",
      },
      {
        sequence: 2,
        origin: "DEL",
        destination: "GOI",
        departure_date: "2026-12-13",
        origin_airport_code: "DEL",
        destination_airport_code: "GOI",
        destination_city: "Goa",
      },
    ],
    stays: [
      {
        sequence: 1,
        destination: "DEL",
        destination_city: "Delhi",
        check_in_date: "2026-12-10",
        check_out_date: "2026-12-13",
        travelers: 2,
        rooms: 1,
      },
    ],
  },
  trip_options: [
    {
      multi_city_option_id: "MC-DEMO-1",
      route: "HYD -> DEL -> GOI",
      legs: [
        {
          sequence: 1,
          origin_airport_code: "HYD",
          destination_airport_code: "DEL",
          departure_date: "2026-12-10",
          flight: successFlightPayload.results[0],
        },
      ],
      stays: [
        {
          sequence: 1,
          destination_city: "Delhi",
          check_in_date: "2026-12-10",
          check_out_date: "2026-12-13",
          travelers: 2,
          rooms: 1,
          hotel: {
            ...successHotelPayload.results[0],
            location: { ...successHotelPayload.results[0].location, city: "Delhi" },
          },
        },
      ],
      pricing_summary: {
        flight_total: 8450,
        hotel_total: 19200,
        estimated_trip_total: 27650,
        currency: "INR",
        notes: [],
      },
      fit_summary: { label: "BALANCED", reasons: ["Balanced transportation and accommodation trade-off"] },
      explanation: ["Balanced transportation and accommodation trade-off"],
      source: { flight_source: "DEMO", hotel_source: "DEMO", trip_source_mode: "DEMO" },
    },
  ],
  metadata: {
    option_count: 1,
    option_limit: 8,
    max_flights_per_leg: 2,
    max_hotels_per_stay: 2,
    ordering_strategy: ["priority_balanced"],
    combination_strategy: "bounded",
    generated_at: "2026-08-25T14:00:00",
  },
  source: { source_mode: "DEMO", flight_source_modes: ["DEMO"], hotel_source_modes: ["DEMO"] },
  domain_outcomes: [
    {
      scope: "LEG",
      sequence: 1,
      domain: "flight",
      status: "SUCCESS",
      result_count: 1,
      message: "Flight options available for this leg.",
    },
  ],
  can_generate_complete_journeys: true,
  warnings: [],
};

describe("App hotel discovery", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("renders hotel search inputs and preserves existing sections", () => {
    render(<App />);

    expect(screen.getByLabelText(/^trip origin$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^trip destination$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^hotel destination$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^check-in date$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^check-out date$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^guests$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^rooms$/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /flight discovery/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /planning preview/i })).toBeVisible();
    expect(screen.getByRole("navigation", { name: /roametry planning journey/i })).toBeVisible();
    expect(screen.getByRole("link", { name: /1\. discover destinations/i })).toBeVisible();
  });

  it("submits trip planning request and renders combined pricing", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successTripPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<App />);
    await fillAndSubmitTripForm();

    expect(await screen.findByText(/^value$/i)).toBeVisible();
    expect(screen.getByText(/inr 27,650/i)).toBeVisible();
    expect(screen.getByText(/estimated trip total includes flight total/i)).toBeVisible();
    expect(screen.getByText(/strong flight value/i)).toBeVisible();
    expect(screen.getAllByText(/based on what you told us/i).length).toBeGreaterThan(0);
  });

  it("renders partial trip result state", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ...successTripPayload,
          planning_status: "PARTIAL_SUCCESS",
          trip_options: [],
          domain_outcomes: [
            { domain: "flight", status: "PROVIDER_ERROR", result_count: 0, message: "Flight service is temporarily unavailable." },
            { domain: "hotel", status: "SUCCESS", result_count: 1, message: "Hotel options available." },
          ],
        }),
        {
          status: 207,
          headers: { "Content-Type": "application/json" },
        }
      )
    );

    render(<App />);
    await fillAndSubmitTripForm();

    expect(await screen.findByText(/partial trip results/i)).toBeVisible();
    expect(screen.getByText(/flight service is temporarily unavailable/i)).toBeVisible();
  });

  it("enforces max trip-option selection of 3", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(multiTripPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<App />);
    await fillAndSubmitTripForm();

    const selectButtons = await screen.findAllByRole("button", { name: /select for compare/i });
    await userEvent.click(selectButtons[0]);
    await userEvent.click(selectButtons[1]);
    await userEvent.click(selectButtons[2]);
    await userEvent.click(selectButtons[3]);

    expect(screen.getByText(/selected for compare: 3/i)).toBeVisible();
    expect(screen.getByText(/up to 3 options/i)).toBeVisible();
  });

  it("applies scenario and shows what-changed explanation", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successTripPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(scenarioPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    render(<App />);
    await fillAndSubmitTripForm();

    await userEvent.click(await screen.findByRole("button", { name: /select for compare/i }));
    await userEvent.click(screen.getByRole("button", { name: /^compare$/i }));

    await userEvent.type(screen.getByLabelText(/^scenario travelers$/i), "3");
    await userEvent.type(screen.getByLabelText(/^scenario rooms$/i), "2");
    await userEvent.click(screen.getByRole("button", { name: /apply scenario/i }));

    expect(await screen.findByText(/what changed/i)).toBeVisible();
    expect(screen.getByText(/hotel total changed because room count changed/i)).toBeVisible();
  });

  it("resets scenario state", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successTripPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(scenarioPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    render(<App />);
    await fillAndSubmitTripForm();

    await userEvent.click(await screen.findByRole("button", { name: /select for compare/i }));
    await userEvent.click(screen.getByRole("button", { name: /^compare$/i }));
    await userEvent.type(screen.getByLabelText(/^scenario travelers$/i), "3");
    await userEvent.click(screen.getByRole("button", { name: /apply scenario/i }));
    await screen.findByText(/what changed/i);

    await userEvent.click(screen.getByRole("button", { name: /reset scenario/i }));
    expect(screen.queryByText(/what changed/i)).not.toBeInTheDocument();
  });

  it("saves scenario with default name and lists it in decision workspace", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successTripPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<App />);
    await fillAndSubmitTripForm();

    await userEvent.click(await screen.findByRole("button", { name: /^save scenario$/i }));

    const dialog = screen.getByRole("dialog");
    const nameInput = within(dialog).getByLabelText(/^scenario name$/i) as HTMLInputElement;
    expect(nameInput.value).toMatch(/goi - balanced/i);

    await userEvent.click(within(dialog).getByRole("button", { name: /^save scenario$/i }));

    expect(await screen.findByRole("heading", { name: /goi - balanced/i })).toBeVisible();
  });

  it("validates empty scenario name", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successTripPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<App />);
    await fillAndSubmitTripForm();

    await userEvent.click(await screen.findByRole("button", { name: /^save scenario$/i }));
    const dialog = screen.getByRole("dialog");
    const nameInput = within(dialog).getByLabelText(/^scenario name$/i);
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, "   ");
    await userEvent.click(within(dialog).getByRole("button", { name: /^save scenario$/i }));

    expect(await within(dialog).findByRole("alert")).toHaveTextContent(/name is required/i);
  });

  it("builds a single-trip itinerary from a chosen saved plan", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successTripPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<App />);
    await fillAndSubmitTripForm();

    await userEvent.click(await screen.findByRole("button", { name: /select for compare/i }));
    await userEvent.click(screen.getByRole("button", { name: /^save scenario$/i }));
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: /^save scenario$/i })
    );

    await userEvent.click(screen.getByRole("button", { name: /^build trip$/i }));

    expect(await screen.findByText(/trip itinerary created/i)).toBeVisible();
    expect(screen.getByRole("heading", { name: /trip brief/i })).toBeVisible();
    expect(screen.getByRole("button", { name: /print or save trip brief/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /chronological itinerary/i })).toBeVisible();
    expect(screen.getByText(/status: chosen/i)).toBeVisible();

    await userEvent.selectOptions(screen.getByLabelText(/trip status/i), "READY");
    expect(await screen.findByText(/itinerary status updated to ready/i)).toBeVisible();
  }, 15_000);

  it("builds a multi-city itinerary from canonical chosen option data", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successMultiCityPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<App />);
    await fillAndSubmitMultiCityForm();

    await userEvent.click(await screen.findByRole("button", { name: /select for compare/i }));
    await userEvent.click(screen.getByRole("button", { name: /^save scenario$/i }));
    await userEvent.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: /^save scenario$/i })
    );

    await userEvent.click(screen.getByRole("button", { name: /^build trip$/i }));

    expect(await screen.findByText(/multi-city itinerary created/i)).toBeVisible();
    expect(screen.getByRole("heading", { name: /trip brief/i })).toBeVisible();
    expect(screen.getByRole("heading", { name: /chronological itinerary/i })).toBeVisible();
    expect(screen.getAllByText(/travel day/i).length).toBeGreaterThan(0);
  }, 15_000);

  it("submits valid hotel search and renders stay details", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successHotelPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<App />);
    await fillAndSubmitHotelForm();

    expect(await screen.findByText(/azure coast retreat/i)).toBeVisible();
    expect(screen.getByText(/inr 6,400 \/ night/i)).toBeVisible();
    expect(screen.getByText(/3 nights - total inr 19,200/i)).toBeVisible();
    expect(screen.getByText(/demo hotel data/i)).toBeVisible();
  });

  it("shows hotel loading state while request is pending", async () => {
    let resolveFetch: ((value: Response) => void) | null = null;
    const pending = new Promise<Response>((resolve) => {
      resolveFetch = resolve;
    });

    vi.spyOn(globalThis, "fetch").mockReturnValue(pending);

    render(<App />);
    await fillAndSubmitHotelForm();

    expect(screen.getAllByText(/exploring stays for your trip/i).length).toBeGreaterThan(0);

    resolveFetch?.(
      new Response(JSON.stringify(successHotelPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    await waitFor(() => {
      expect(screen.getByText(/demo hotel data/i)).toBeVisible();
    });
  });

  it("renders hotel validation error returned by API", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            type: "VALIDATION_ERROR",
            message: "Hotel search validation failed.",
            details: [
              {
                code: "ZERO_NIGHT_STAY",
                field: "check_out_date",
                message: "Stay must include at least one night.",
              },
            ],
          },
        }),
        { status: 422, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<App />);
    await fillAndSubmitHotelForm({ checkOut: "2026-11-10" });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /please review your stay details/i
    );
    expect(screen.getAllByText(/stay must include at least one night/i).length).toBeGreaterThan(0);
  });

  it("renders hotel API failure state", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network down"));

    render(<App />);
    await fillAndSubmitHotelForm();

    expect(await screen.findByRole("alert")).toHaveTextContent(/hotel search is unavailable/i);
  });

  it("renders hotel empty-result guidance", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          ...successHotelPayload,
          results: [],
          metadata: { ...successHotelPayload.metadata, result_count: 0 },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      )
    );

    render(<App />);
    await fillAndSubmitHotelForm();

    expect(await screen.findByText(/no hotel options found/i)).toBeVisible();
    expect(screen.getByText(/what to change/i)).toBeVisible();
  });

  it("keeps BUILD-04 flight search path available", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successFlightPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<App />);
    await fillAndSubmitFlightForm();

    expect(await screen.findByText(/indigo 6e 214/i)).toBeVisible();
    expect(screen.getByText(/demo flight data/i)).toBeVisible();
  });

  it("shows unified workspace with both single-trip and multi-city decisions", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successTripPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successMultiCityPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    render(<App />);

    await fillAndSubmitTripForm();
    await userEvent.click(
      within(getSectionByHeading(/trip planning/i)).getByRole("button", { name: /^save scenario$/i })
    );
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /^save scenario$/i }));

    await fillAndSubmitMultiCityForm();
    await userEvent.click(
      within(getSectionByHeading(/multi-city journey planner/i)).getByRole("button", { name: /^save scenario$/i })
    );
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /^save scenario$/i }));

    expect(await screen.findByRole("heading", { name: /goi - balanced/i })).toBeVisible();
    expect(await screen.findByRole("heading", { name: /hyd to goi - multi-city/i })).toBeVisible();

    await userEvent.selectOptions(screen.getByLabelText(/planning type/i), "MULTI_CITY");
    expect(screen.getByText(/matching: 1/i)).toBeVisible();
  }, 10_000);

  it("routes restore through the correct planner API by journey type", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successTripPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successMultiCityPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successTripPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify(successMultiCityPayload), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      );

    render(<App />);

    await fillAndSubmitTripForm();
    await userEvent.click(
      within(getSectionByHeading(/trip planning/i)).getByRole("button", { name: /^save scenario$/i })
    );
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /^save scenario$/i }));

    await fillAndSubmitMultiCityForm();
    await userEvent.click(
      within(getSectionByHeading(/multi-city journey planner/i)).getByRole("button", { name: /^save scenario$/i })
    );
    await userEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: /^save scenario$/i }));

    const singleCard = screen.getByRole("heading", { name: /goi - balanced/i }).closest("article");
    const multiCard = screen.getByRole("heading", { name: /hyd to goi - multi-city/i }).closest("article");
    if (!singleCard || !multiCard) {
      throw new Error("Expected saved scenario cards");
    }

    await userEvent.click(within(singleCard).getByRole("button", { name: /^continue$/i }));
    await userEvent.click(within(multiCard).getByRole("button", { name: /^continue$/i }));

    const requestUrls = fetchSpy.mock.calls.map((call) => String(call[0]));
    expect(requestUrls.some((url) => url.includes("/api/v1/trips/plan"))).toBe(true);
    expect(requestUrls.some((url) => url.includes("/api/v1/trips/multi-city/plan"))).toBe(true);
  }, 10_000);

  it("reconciles unavailable single-trip selected options during restore", async () => {
    window.localStorage.setItem(
      "roametry.saved_scenarios.v1",
      JSON.stringify([
        {
          id: "legacy-single-1",
          schema_version: 2,
          name: "Goi - Legacy",
          journey_kind: "SINGLE_TRIP",
          base_request: {
            origin: "HYD",
            destination: "GOI",
            departure_date: "2026-12-10",
            return_date: "2026-12-13",
            travelers: 2,
            rooms: 1,
            trip_type: "ROUND_TRIP",
          },
          scenario: {
            travelers: null,
            rooms: null,
            budget_limit: null,
            priority: "BALANCED",
          },
          selected_option_ids: ["MISSING-OPTION"],
          snapshot: {
            best_trip_option_id: "MISSING-OPTION",
            estimated_trip_total: 27650,
            flight_total: 8450,
            hotel_total: 19200,
            fit_label: "VALUE",
            currency: "INR",
            route_summary: "HYD -> GOI",
            leg_count: 1,
            stay_count: 1,
          },
          created_at: "2026-08-25T10:00:00Z",
          updated_at: "2026-08-25T10:00:00Z",
        },
      ])
    );

    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(successTripPayload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    );

    render(<App />);

    const card = await screen.findByRole("heading", { name: /goi - legacy/i });
    const article = card.closest("article");
    if (!article) {
      throw new Error("Expected saved scenario card");
    }

    await userEvent.click(within(article).getByRole("button", { name: /^continue$/i }));

    expect(await screen.findByText(/restored single trip decision and recalculated options/i)).toBeVisible();
    expect(await screen.findByText(/no longer available after recalculation/i)).toBeVisible();

    const requestUrls = fetchSpy.mock.calls.map((call) => String(call[0]));
    expect(requestUrls.filter((url) => url.includes("/api/v1/trips/plan"))).toHaveLength(1);
    expect(requestUrls.some((url) => url.includes("/api/v1/trips/scenario"))).toBe(false);
  });
});

describe("App shell home experience", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it("renders clear home hierarchy and primary navigation", () => {
    render(<App />);

    const nav = screen.getByRole("navigation", { name: /roametry primary navigation/i });
    expect(within(nav).getByRole("link", { name: /^home$/i })).toBeVisible();
    expect(within(nav).getByRole("link", { name: /^plan a trip$/i })).toBeVisible();
    expect(within(nav).getByRole("link", { name: /^multi-city$/i })).toBeVisible();
    expect(within(nav).getByRole("link", { name: /^compare$/i })).toBeVisible();
    expect(within(nav).getByRole("link", { name: /^itinerary$/i })).toBeVisible();
    expect(within(nav).getByRole("link", { name: /^workspace$/i })).toBeVisible();

    expect(
      screen.getByRole("heading", { name: /plan the trip, compare the options, and make a decision you can trust/i })
    ).toBeVisible();
    expect(screen.getByRole("button", { name: /^menu$/i })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getAllByRole("link", { name: /^plan a trip$/i }).length).toBeGreaterThan(0);
  });

  it("supports accessible mobile-nav toggle and active navigation state", async () => {
    render(<App />);
    const user = userEvent.setup();

    const nav = screen.getByRole("navigation", { name: /roametry primary navigation/i });
    const menuButton = screen.getByRole("button", { name: /^menu$/i });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");

    await user.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");

    const compareLink = within(nav).getByRole("link", { name: /^compare$/i });
    await user.click(compareLink);
    expect(compareLink).toHaveClass("is-active");

    await user.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
  });

  it("shows contextual continue state when recent saved decisions exist", () => {
    window.localStorage.setItem(
      "roametry.saved_scenarios.v1",
      JSON.stringify([
        {
          id: "scenario_home_1",
          schema_version: 2,
          name: "Goi - Balanced",
          journey_kind: "SINGLE_TRIP",
          base_request: {
            origin: "HYD",
            destination: "GOI",
            departure_date: "2026-12-10",
            return_date: "2026-12-13",
            travelers: 2,
            rooms: 1,
            trip_type: "ROUND_TRIP",
          },
          scenario: {
            travelers: null,
            rooms: null,
            budget_limit: null,
            priority: "BALANCED",
          },
          selected_option_ids: ["TRIP-DEMO-HYD-GOI-1-DEMO-GOA-2"],
          snapshot: {
            best_trip_option_id: "TRIP-DEMO-HYD-GOI-1-DEMO-GOA-2",
            estimated_trip_total: 27650,
            flight_total: 8450,
            hotel_total: 19200,
            fit_label: "VALUE",
            currency: "INR",
            route_summary: "HYD -> GOI",
            leg_count: 1,
            stay_count: 1,
          },
          created_at: "2026-08-25T10:00:00Z",
          updated_at: "2026-08-25T10:00:00Z",
        },
      ])
    );

    render(<App />);

    expect(screen.getByText(/recent decision:/i)).toBeVisible();
    expect(screen.getByRole("button", { name: /continue recent decision/i })).toBeVisible();
  });

  it("loads trip planning with home quick-start details", async () => {
    render(<App />);
    const user = userEvent.setup();
    const quickStart = screen.getByRole("form", { name: /start planning quickly/i });

    await user.clear(within(quickStart).getByLabelText(/^from$/i));
    await user.type(within(quickStart).getByLabelText(/^from$/i), "BLR");
    await user.clear(within(quickStart).getByLabelText(/^destination$/i));
    await user.type(within(quickStart).getByLabelText(/^destination$/i), "DEL");
    await user.type(within(quickStart).getByLabelText(/^start date$/i), "2026-12-10");
    await user.type(within(quickStart).getByLabelText(/^end date$/i), "2026-12-14");
    await user.clear(within(quickStart).getByLabelText(/^travelers$/i));
    await user.type(within(quickStart).getByLabelText(/^travelers$/i), "3");
    await user.click(within(quickStart).getByRole("button", { name: /^start planning$/i }));

    const tripPlanning = screen.getByRole("heading", { name: /^trip planning$/i }).closest("section");
    if (!tripPlanning) {
      throw new Error("Trip planning section not found.");
    }

    await waitFor(() => {
      expect(within(tripPlanning).getByLabelText(/^trip origin$/i)).toHaveValue("BLR");
      expect(within(tripPlanning).getByLabelText(/^trip destination$/i)).toHaveValue("DEL");
      expect(within(tripPlanning).getByLabelText(/^trip departure date$/i)).toHaveValue("2026-12-10");
      expect(within(tripPlanning).getByLabelText(/^trip return date$/i)).toHaveValue("2026-12-14");
      expect(within(tripPlanning).getByLabelText(/^trip travelers$/i)).toHaveValue(3);
    });

    expect(
      screen.getByText(/planning starter is ready in trip planning/i)
    ).toBeVisible();
  });
});

async function fillAndSubmitHotelForm(
  overrides?: Partial<{
    destination: string;
    checkIn: string;
    checkOut: string;
    guests: string;
    rooms: string;
  }>
) {
  const user = userEvent.setup();
  const values = {
    destination: overrides?.destination ?? "Goa",
    checkIn: overrides?.checkIn ?? "2026-11-10",
    checkOut: overrides?.checkOut ?? "2026-11-13",
    guests: overrides?.guests ?? "2",
    rooms: overrides?.rooms ?? "1",
  };

  await user.type(screen.getByLabelText(/^hotel destination$/i), values.destination);
  await user.type(screen.getByLabelText(/^check-in date$/i), values.checkIn);
  await user.type(screen.getByLabelText(/^check-out date$/i), values.checkOut);

  const guests = screen.getByLabelText(/^guests$/i);
  await user.clear(guests);
  await user.type(guests, values.guests);

  const rooms = screen.getByLabelText(/^rooms$/i);
  await user.clear(rooms);
  await user.type(rooms, values.rooms);

  await user.click(screen.getByRole("button", { name: /search stays/i }));
}

async function fillAndSubmitFlightForm(
  overrides?: Partial<{ origin: string; destination: string; departure: string; returnDate: string; travelers: string }>
) {
  const user = userEvent.setup();
  const values = {
    origin: overrides?.origin ?? "BLR",
    destination: overrides?.destination ?? "DEL",
    departure: overrides?.departure ?? "2026-10-10",
    returnDate: overrides?.returnDate ?? "2026-10-14",
    travelers: overrides?.travelers ?? "2",
  };

  await user.type(screen.getByLabelText(/^flight origin$/i), values.origin);
  await user.type(screen.getByLabelText(/^flight destination$/i), values.destination);
  await user.type(screen.getByLabelText(/^departure date$/i), values.departure);
  await user.type(screen.getByLabelText(/^return date$/i), values.returnDate);

  const travelers = screen.getByLabelText(/^traveler count$/i);
  await user.clear(travelers);
  await user.type(travelers, values.travelers);

  await user.click(screen.getByRole("button", { name: /search flights/i }));
}

async function fillAndSubmitTripForm(
  overrides?: Partial<{
    origin: string;
    destination: string;
    departure: string;
    returnDate: string;
    travelers: string;
    rooms: string;
  }>
) {
  const user = userEvent.setup();
  const section = getSectionByHeading(/trip planning/i);
  const scoped = within(section);
  const values = {
    origin: overrides?.origin ?? "HYD",
    destination: overrides?.destination ?? "GOI",
    departure: overrides?.departure ?? "2026-12-10",
    returnDate: overrides?.returnDate ?? "2026-12-13",
    travelers: overrides?.travelers ?? "2",
    rooms: overrides?.rooms ?? "1",
  };

  const origin = scoped.getByLabelText(/^trip origin$/i);
  await user.clear(origin);
  await user.type(origin, values.origin);

  const destination = scoped.getByLabelText(/^trip destination$/i);
  await user.clear(destination);
  await user.type(destination, values.destination);

  await user.type(scoped.getByLabelText(/^trip departure date$/i), values.departure);
  await user.type(scoped.getByLabelText(/^trip return date$/i), values.returnDate);

  const travelers = scoped.getByLabelText(/^trip travelers$/i);
  await user.clear(travelers);
  await user.type(travelers, values.travelers);

  const rooms = scoped.getByLabelText(/^trip rooms$/i);
  await user.clear(rooms);
  await user.type(rooms, values.rooms);

  await user.click(scoped.getByRole("button", { name: /find my options/i }));
}

async function fillAndSubmitMultiCityForm() {
  const user = userEvent.setup();

  const heading = screen.getByRole("heading", { name: /multi-city journey planner/i });
  const section = heading.closest("section");
  if (!section) {
    throw new Error("Multi-city section not found");
  }
  const scoped = within(section);

  const departureDates = scoped.getAllByLabelText(/^leg departure date$/i);
  await user.clear(departureDates[0]);
  await user.type(departureDates[0], "2026-12-10");
  await user.clear(departureDates[1]);
  await user.type(departureDates[1], "2026-12-13");

  const checkIns = scoped.getAllByLabelText(/^check-in$/i);
  await user.clear(checkIns[0]);
  await user.type(checkIns[0], "2026-12-10");
  await user.clear(checkIns[1]);
  await user.type(checkIns[1], "2026-12-13");

  const checkOuts = scoped.getAllByLabelText(/^check-out$/i);
  await user.clear(checkOuts[0]);
  await user.type(checkOuts[0], "2026-12-13");
  await user.clear(checkOuts[1]);
  await user.type(checkOuts[1], "2026-12-16");

  await user.click(scoped.getByRole("button", { name: /^find my options$/i }));
}

function getSectionByHeading(name: RegExp): HTMLElement {
  const heading = screen.getByRole("heading", { name });
  const section = heading.closest("section");
  if (!section) {
    throw new Error(`Section not found for heading pattern: ${name.toString()}`);
  }
  return section;
}

