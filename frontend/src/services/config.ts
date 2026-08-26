export function getApiBaseUrl(): string {
  const value = import.meta.env.VITE_API_BASE_URL as string | undefined;
  return value?.trim() || "http://127.0.0.1:8000";
}

export function isRealDataModeEnabled(): boolean {
  const raw = import.meta.env.VITE_REAL_DATA_ENABLED as string | undefined;
  if (!raw) {
    return false;
  }
  return ["1", "true", "yes", "on"].includes(raw.trim().toLowerCase());
}

