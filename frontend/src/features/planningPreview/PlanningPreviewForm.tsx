import { FormEvent, useMemo, useState } from "react";

import {
  ApiClientError,
  ValidationApiError,
} from "../../services/apiClient";
import { requestPlanningPreview } from "../../services/planningPreviewApi";
import type {
  PlanningPreviewRequest,
  PlanningPreviewResponse,
  ValidationMessage,
} from "../../types/planning";

type FormState = {
  destination: string;
  startDate: string;
  endDate: string;
  travelers: string;
  budget: string;
};

type UiStatus =
  | "IDLE"
  | "LOADING"
  | "SUCCESS"
  | "VALIDATION_ERROR"
  | "API_ERROR";

const initialState: FormState = {
  destination: "",
  startDate: "",
  endDate: "",
  travelers: "1",
  budget: "",
};

export function PlanningPreviewForm() {
  const [form, setForm] = useState<FormState>(initialState);
  const [status, setStatus] = useState<UiStatus>("IDLE");
  const [preview, setPreview] = useState<PlanningPreviewResponse | null>(null);
  const [validationMessages, setValidationMessages] = useState<ValidationMessage[]>(
    []
  );
  const [apiMessage, setApiMessage] = useState<string>("");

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
    setValidationMessages([]);
    setApiMessage("");
    setPreview(null);

    const payload: PlanningPreviewRequest = {
      destination: form.destination,
      start_date: form.startDate,
      end_date: form.endDate,
      travelers: Number(form.travelers),
      budget: Number(form.budget),
    };

    try {
      const response = await requestPlanningPreview(payload);
      setPreview(response);
      setStatus("SUCCESS");
    } catch (error) {
      if (error instanceof ValidationApiError) {
        setValidationMessages(
          error.details.map((item) => ({
            code: item.code,
            field: item.field,
            message: item.message,
            severity: "error",
          }))
        );
        setStatus("VALIDATION_ERROR");
        return;
      }

      if (error instanceof ApiClientError) {
        setApiMessage(error.message);
      } else {
        setApiMessage("Unable to connect to Roametry service.");
      }
      setStatus("API_ERROR");
    }
  };

  return (
    <section className="surface-card" aria-labelledby="planning-preview-title">
      <h2 id="planning-preview-title">Planning Preview</h2>
      <p className="section-intro">
        Submit a minimal planning intent to verify Roametry&apos;s first
        end-to-end architecture slice.
      </p>

      <form className="preview-form" onSubmit={onSubmit} noValidate>
        <div className="field-group full">
          <label htmlFor="destination">Destination</label>
          <input
            id="destination"
            name="destination"
            type="text"
            value={form.destination}
            onChange={(event) =>
              setForm((current) => ({
                ...current,
                destination: event.target.value,
              }))
            }
            aria-invalid={Boolean(messageMap.destination)}
            aria-describedby={messageMap.destination ? "destination-error" : undefined}
            required
            placeholder="e.g., Bengaluru"
          />
          {messageMap.destination ? (
            <p id="destination-error" className="field-error">
              {messageMap.destination}
            </p>
          ) : null}
        </div>

        <div className="field-group">
          <label htmlFor="start-date">Start Date</label>
          <input
            id="start-date"
            name="start-date"
            type="date"
            value={form.startDate}
            onChange={(event) =>
              setForm((current) => ({ ...current, startDate: event.target.value }))
            }
            aria-invalid={Boolean(messageMap.start_date)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="end-date">End Date</label>
          <input
            id="end-date"
            name="end-date"
            type="date"
            value={form.endDate}
            onChange={(event) =>
              setForm((current) => ({ ...current, endDate: event.target.value }))
            }
            aria-invalid={Boolean(messageMap.end_date)}
            aria-describedby={messageMap.end_date ? "end-date-error" : undefined}
            required
          />
          {messageMap.end_date ? (
            <p id="end-date-error" className="field-error">
              {messageMap.end_date}
            </p>
          ) : null}
        </div>

        <div className="field-group">
          <label htmlFor="travelers">Travelers</label>
          <input
            id="travelers"
            name="travelers"
            type="number"
            min={1}
            max={20}
            value={form.travelers}
            onChange={(event) =>
              setForm((current) => ({ ...current, travelers: event.target.value }))
            }
            aria-invalid={Boolean(messageMap.travelers)}
            required
          />
        </div>

        <div className="field-group">
          <label htmlFor="budget">Budget (INR)</label>
          <input
            id="budget"
            name="budget"
            type="number"
            min={0}
            step="0.01"
            value={form.budget}
            onChange={(event) =>
              setForm((current) => ({ ...current, budget: event.target.value }))
            }
            aria-invalid={Boolean(messageMap.budget)}
            required
            placeholder="e.g., 45000"
          />
        </div>

        <button type="submit" className="primary-button" disabled={isLoading}>
          {isLoading ? "Previewing..." : "Preview My Journey"}
        </button>
      </form>

      {status === "LOADING" ? (
        <p className="status-note" role="status">
          Validating your planning intent...
        </p>
      ) : null}

      {status === "SUCCESS" && preview?.normalized_intent ? (
        <section className="result-card" aria-live="polite">
          <h3>Request ready for planning workflow</h3>
          <ul>
            <li>Destination: {preview.normalized_intent.destination}</li>
            <li>
              Dates: {preview.normalized_intent.start_date} to
              {" "}
              {preview.normalized_intent.end_date}
            </li>
            <li>Travelers: {preview.normalized_intent.travelers}</li>
            <li>
              Budget: {preview.normalized_intent.currency}
              {" "}
              {preview.normalized_intent.budget.toLocaleString()}
            </li>
          </ul>
          <p>{preview.notes.join(" ")}</p>
        </section>
      ) : null}

      {status === "VALIDATION_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>We need a few corrections</h3>
          <ul>
            {validationMessages.map((message) => (
              <li key={`${message.field}-${message.code}`}>{message.message}</li>
            ))}
          </ul>
        </section>
      ) : null}

      {status === "API_ERROR" ? (
        <section className="status-error" role="alert">
          <h3>Roametry service is unavailable</h3>
          <p>{apiMessage || "Please retry in a moment."}</p>
        </section>
      ) : null}
    </section>
  );
}

