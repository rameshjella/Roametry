"""Application service for BUILD-03 deterministic planning preview."""

from app.models.planning_preview import (
    NormalizedPlanningIntent,
    PlanningPreviewRequest,
    PlanningPreviewResponse,
    ValidationMessage,
)


class PlanningPreviewService:
    """Validates and normalizes a minimal planning intent without provider calls."""

    def generate_preview(self, intent: PlanningPreviewRequest) -> PlanningPreviewResponse:
        normalized_destination = " ".join(intent.destination.split()).strip()

        messages: list[ValidationMessage] = []

        if not normalized_destination:
            messages.append(
                ValidationMessage(
                    code="DESTINATION_REQUIRED",
                    field="destination",
                    message="Destination is required.",
                )
            )

        if intent.end_date < intent.start_date:
            messages.append(
                ValidationMessage(
                    code="DATE_RANGE_INVALID",
                    field="end_date",
                    message="End date cannot be before start date.",
                )
            )

        if intent.travelers < 1:
            messages.append(
                ValidationMessage(
                    code="TRAVELERS_INVALID",
                    field="travelers",
                    message="Travelers must be at least 1.",
                )
            )

        if intent.budget < 0:
            messages.append(
                ValidationMessage(
                    code="BUDGET_INVALID",
                    field="budget",
                    message="Budget cannot be negative.",
                )
            )

        if messages:
            return PlanningPreviewResponse(
                accepted=False,
                planning_status="VALIDATION_FAILED",
                validation_messages=messages,
                notes=[
                    "This is a BUILD-03 foundation slice.",
                    "Travel providers are not connected yet.",
                ],
            )

        return PlanningPreviewResponse(
            accepted=True,
            planning_status="INTENT_VALIDATED_FOUNDATION_READY",
            normalized_intent=NormalizedPlanningIntent(
                destination=normalized_destination.title(),
                start_date=intent.start_date,
                end_date=intent.end_date,
                travelers=intent.travelers,
                budget=round(intent.budget, 2),
            ),
            validation_messages=[],
            notes=[
                "Request understood and normalized.",
                "Travel providers will be connected in a later build.",
            ],
        )

