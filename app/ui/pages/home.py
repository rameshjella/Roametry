"""Home page for BUILD-01 foundation shell."""

from app.config import AppSettings


def build_status_lines(settings: AppSettings) -> list[str]:
    mode = "Demo Mode" if settings.demo_mode else "Live Mode (not yet available)"
    return [
        "Planning engine status: foundation build in progress.",
        f"Environment: {settings.environment}",
        f"Mode: {mode}",
    ]

