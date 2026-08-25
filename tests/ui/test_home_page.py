from app.config.settings import AppSettings
from app.ui.pages.home import build_status_lines
from app.ui.styles.theme import app_css


def test_home_status_lines_include_mode_and_environment() -> None:
    settings = AppSettings(environment="test", demo_mode=True)
    lines = build_status_lines(settings)

    assert any("Environment: test" in line for line in lines)
    assert any("Demo Mode" in line for line in lines)


def test_css_contains_brand_classes() -> None:
    css = app_css()
    assert ".roametry-shell" in css
    assert ".roametry-title" in css

