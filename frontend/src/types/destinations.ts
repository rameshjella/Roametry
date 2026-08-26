export type DestinationSearchRequest = {
  query: string;
  limit?: number;
};

export type DestinationActivityRequest = {
  destination_query: string;
  latitude?: number | null;
  longitude?: number | null;
  interest_tags?: string[];
  limit?: number;
};

export type DestinationRecord = {
  id: string;
  name: string;
  canonical_display_name: string;
  city_or_locality: string | null;
  region: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  destination_type: string | null;
  source: string;
  source_id: string;
};

export type DestinationSearchResponse = {
  slice: "BUILD-40_DESTINATION_DISCOVERY";
  search_status: "SUCCESS" | "EMPTY" | "UNAVAILABLE" | "INVALID_QUERY";
  query: string;
  results: DestinationRecord[];
  metadata: {
    result_count: number;
    result_limit: number;
    ordering_strategy: string[];
    deduplication_strategy: string[];
    generated_at: string;
  };
  provenance: {
    provider_id: string;
    provider_name: string;
    source_mode: "LIVE" | "DEMO" | "UNAVAILABLE";
    freshness: "RETRIEVED" | "CACHED" | "UNAVAILABLE" | "UNKNOWN";
    retrieved_at: string | null;
    attribution: string | null;
  };
  message: string;
  warnings: string[];
};

export type DestinationActivityRecord = {
  id: string;
  name: string;
  canonical_display_name: string;
  category: string;
  city_or_locality: string | null;
  region: string | null;
  country: string | null;
  latitude: number | null;
  longitude: number | null;
  distance_from_center_km: number | null;
  source: string;
  source_id: string;
  source_url: string | null;
};

export type DestinationActivityResponse = {
  slice: "BUILD-41_DESTINATION_ACTIVITY_CONTEXT";
  status: "SUCCESS" | "PARTIAL_SUCCESS" | "EMPTY" | "UNAVAILABLE" | "INVALID_QUERY";
  destination_query: string;
  activity_results: DestinationActivityRecord[];
  metadata: {
    result_count: number;
    result_limit: number;
    ordering_strategy: string[];
    generated_at: string;
  };
  provenance: {
    provider_id: string;
    provider_name: string;
    source_mode: "LIVE" | "DEMO" | "UNAVAILABLE";
    freshness: "RETRIEVED" | "CACHED" | "UNAVAILABLE" | "UNKNOWN";
    retrieved_at: string | null;
    attribution: string | null;
  };
  message: string;
  warnings: string[];
};

