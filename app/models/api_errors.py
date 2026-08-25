"""API error contract models for user-safe responses."""

from pydantic import BaseModel, Field

from app.models.planning_preview import ValidationMessage


class ApiErrorPayload(BaseModel):
    type: str
    message: str
    details: list[ValidationMessage] = Field(default_factory=list)


class ApiErrorResponse(BaseModel):
    error: ApiErrorPayload

