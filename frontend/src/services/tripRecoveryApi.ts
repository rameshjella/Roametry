import { postJson } from "./apiClient";
import type {
  ConstraintRecoveryRequest,
  ConstraintRecoveryResponse,
} from "../types/trips";

export async function evaluateConstraintRecovery(
  payload: ConstraintRecoveryRequest
): Promise<ConstraintRecoveryResponse> {
  return postJson<ConstraintRecoveryRequest, ConstraintRecoveryResponse>(
    "/api/v1/trips/recovery",
    payload
  );
}

