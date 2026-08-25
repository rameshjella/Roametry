import logging

from app.utils.logging_utils import configure_logging, get_logger


def test_configure_logging_sets_requested_level() -> None:
    configure_logging("DEBUG")
    logger = get_logger("roametry.test")

    assert logger.isEnabledFor(logging.DEBUG)
