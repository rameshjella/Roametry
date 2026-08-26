export type HotelSearchRequest = {
  destination: string;
  check_in_date: string;
  check_out_date: string;
  guests: number;
  rooms: number;
};

export type HotelOption = {
  option_id: string;
  property_name: string;
  category: string;
  demo_rating: number;
  room_type: string;
  location: {
    city: string;
    area: string;
    distance_from_center_km: number | null;
  };
  check_in_date: string;
  check_out_date: string;
  guests: number;
  rooms: number;
  max_guests_per_room: number;
  amenities: string[];
  price: {
    nightly_price: number;
    total_stay_price: number;
    nights: number;
    currency: string;
  };
  fit_hints: {
    value_hint: "Good value" | "Balanced value" | "Premium stay";
    location_convenience_hint:
      | "Very convenient location"
      | "Convenient location"
      | "Out-of-center location";
    amenity_match_hint:
      | "Amenity-rich stay"
      | "Comfortable essentials"
      | "Limited amenities";
    stay_value_hint:
      | "Good for short stays"
      | "Good for longer stays"
      | "No long-stay benefit";
  };
  cancellation_summary?: string | null;
  source_url?: string | null;
};

export type HotelSearchResponse = {
  slice: "BUILD-05_HOTEL_DISCOVERY";
  request: {
    destination: string;
    check_in_date: string;
    check_out_date: string;
    guests: number;
    rooms: number;
  };
  results: HotelOption[];
  metadata: {
    result_count: number;
    sort_strategy: string[];
    generated_at: string;
  };
  source: {
    source_mode: "DEMO" | "LIVE" | "SANDBOX";
    provider_id: string;
    provider_name: string;
    retrieved_at: string | null;
  };
  warnings: string[];
};

