export type PlanningPreviewRequest = {
  destination: string;
  start_date: string;
  end_date: string;
  travelers: number;
  budget: number;
};

export type ValidationMessage = {
  code: string;
  field: string;
  message: string;
  severity: "error" | "warning";
};

export type NormalizedPlanningIntent = {
  destination: string;
  start_date: string;
  end_date: string;
  travelers: number;
  budget: number;
  currency: string;
};

export type PlanningPreviewResponse = {
  slice: "BUILD-03_FOUNDATION";
  accepted: boolean;
  planning_status: string;
  normalized_intent: NormalizedPlanningIntent | null;
  validation_messages: ValidationMessage[];
  notes: string[];
};

export type ApiErrorResponse = {
  error: {
    type: string;
    message: string;
    details: ValidationMessage[];
  };
};

