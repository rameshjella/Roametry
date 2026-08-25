export function getApiBaseUrl(): string {
  const value = import.meta.env.VITE_API_BASE_URL as string | undefined;
  return value?.trim() || "http://127.0.0.1:8000";
}

