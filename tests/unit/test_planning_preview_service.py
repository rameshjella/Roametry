from datetime import date

from app.application.planning_preview_service import PlanningPreviewService
from app.models.planning_preview import PlanningPreviewRequest


service = PlanningPreviewService()


def test_service_returns_valid_preview_for_clean_intent() -> None:
    response = service.generate_preview(
        PlanningPreviewRequest(
            destination="  bengaluru  ",
            start_date=date(2026, 11, 2),
            end_date=date(2026, 11, 8),
            travelers=3,
            budget=12345.678,
        )
    )

    assert response.accepted is True
    assert response.normalized_intent is not None
    assert response.normalized_intent.destination == "Bengaluru"
    assert response.normalized_intent.budget == 12345.68


def test_service_collects_deterministic_validation_errors() -> None:
    response = service.generate_preview(
        PlanningPreviewRequest(
            destination="   ",
            start_date=date(2026, 11, 8),
            end_date=date(2026, 11, 2),
            travelers=1,
            budget=0,
        )
    )

    assert response.accepted is False
    assert response.planning_status == "VALIDATION_FAILED"
    codes = {item.code for item in response.validation_messages}
    assert "DESTINATION_REQUIRED" in codes
    assert "DATE_RANGE_INVALID" in codes

