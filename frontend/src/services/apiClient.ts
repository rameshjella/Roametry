import { getApiBaseUrl } from "./config";

export class ValidationApiError extends Error {
  constructor(
    message: string,
    public readonly details: Array<{ field: string; message: string; code: string }>
  ) {
    super(message);
    this.name = "ValidationApiError";
  }
}

export class ApiClientError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiClientError";
  }
}

export async function postJson<TRequest, TResponse>(
  path: string,
  body: TRequest
): Promise<TResponse> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    let parsed: unknown;
    try {
      parsed = await response.json();
    } catch {
      throw new ApiClientError("Unexpected API error occurred.");
    }

    const payload = parsed as {
      error?: { message?: string; details?: Array<{ field: string; message: string; code: string }> };
    };

    if (response.status === 422 && payload.error) {
      throw new ValidationApiError(
        payload.error.message ?? "Validation failed.",
        payload.error.details ?? []
      );
    }

    throw new ApiClientError(payload.error?.message ?? "Unexpected API error occurred.");
  }

  return (await response.json()) as TResponse;
}

