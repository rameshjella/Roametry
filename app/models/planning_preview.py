"""Typed models for the BUILD-03 planning preview vertical slice."""

from datetime import date
from typing import Literal

from pydantic import BaseModel, Field


class PlanningPreviewRequest(BaseModel):
    destination: str = Field(min_length=1, max_length=120)
    start_date: date
    end_date: date
    travelers: int = Field(ge=1, le=20)
    budget: float = Field(ge=0)


class ValidationMessage(BaseModel):
    code: str
    field: str
    message: str
    severity: Literal["error", "warning"] = "error"


class NormalizedPlanningIntent(BaseModel):
    destination: str
    start_date: date
    end_date: date
    travelers: int
    budget: float
    currency: str = "INR"


class PlanningPreviewResponse(BaseModel):
    slice: Literal["BUILD-03_FOUNDATION"] = "BUILD-03_FOUNDATION"
    accepted: bool
    planning_status: str
    normalized_intent: NormalizedPlanningIntent | None = None
    validation_messages: list[ValidationMessage] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)
