import { postJson } from "./apiClient";
import type {
  PlanningPreviewRequest,
  PlanningPreviewResponse,
} from "../types/planning";

export async function requestPlanningPreview(
  payload: PlanningPreviewRequest
): Promise<PlanningPreviewResponse> {
  return postJson<PlanningPreviewRequest, PlanningPreviewResponse>(
    "/api/v1/planning/preview",
    payload
  );
}

