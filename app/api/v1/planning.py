"""Planning preview API routes for BUILD-03."""

from fastapi import APIRouter, HTTPException, status

from app.application.planning_preview_service import PlanningPreviewService
from app.models.planning_preview import PlanningPreviewRequest, PlanningPreviewResponse

router = APIRouter(prefix="/api/v1/planning", tags=["planning"])


@router.post("/preview", response_model=PlanningPreviewResponse)
def preview_planning_intent(intent: PlanningPreviewRequest) -> PlanningPreviewResponse:
    service = PlanningPreviewService()
    preview = service.generate_preview(intent)

    if not preview.accepted:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={
                "type": "VALIDATION_ERROR",
                "message": "Planning preview validation failed.",
                "details": [message.model_dump() for message in preview.validation_messages],
            },
        )

    return preview

