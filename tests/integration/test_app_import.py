from app.main import startup_diagnostics


def test_startup_diagnostics_shape() -> None:
    diagnostics = startup_diagnostics()
    assert set(diagnostics.keys()) == {
        "environment",
        "demo_mode",
        "log_level",
        "app_title",
    }

