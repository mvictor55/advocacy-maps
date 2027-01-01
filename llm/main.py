"""
The module contains all of the Python based Firebase functions

* add_summary_on_document_created - when new bills are written to the database, this function will trigger via on_document_created
* check_same_proposals - once a day, asks AI which bills with nearly the same text are about different subjects, and how the rest differ (off unless AI_SORTING is on)
"""

from datetime import datetime
from zoneinfo import ZoneInfo

from firebase_admin import firestore, initialize_app
from firebase_functions import options, scheduler_fn
import os
from firebase_functions.firestore_fn import (
    on_document_created,
    Event,
    DocumentSnapshot,
)
import bill_on_document_created
import same_proposal
from switches import ai_sorting_enabled

initialize_app()


def is_intersection(keys, required_keys):
    return (keys & required_keys) == required_keys


def set_openai_api_key():
    match os.environ.get("MAPLE_DEV"):
        case "prod":
            if os.environ.get("OPENAI_PROD") is not None:
                os.environ["OPENAI_API_KEY"] = os.environ["OPENAI_PROD"]
        case _:  # if "dev" or unspecified, use OPENAI_DEV
            if os.environ.get("OPENAI_DEV") is not None:
                os.environ["OPENAI_API_KEY"] = os.environ["OPENAI_DEV"]


@on_document_created(
    secrets=["OPENAI_DEV", "OPENAI_PROD"],
    timeout_sec=300,
    memory=options.MemoryOption.GB_1,
    document="generalCourts/{session_id}/bills/{bill_id}",
)
def add_summary_on_document_created(event: Event[DocumentSnapshot | None]) -> None:
    set_openai_api_key()
    bill_on_document_created.run_trigger(event)


BOSTON = ZoneInfo("America/New_York")


def current_court(year: int) -> int:
    """The session of the Legislature that a year is in: the 194th is 2025 and
    2026."""
    return (year - 1637) // 2


@scheduler_fn.on_schedule(
    # After the job that says which bills are one proposal, at 5:43
    # (functions/src/proposals), which reads these answers the next day.
    schedule="17 6 * * *",
    timezone=scheduler_fn.Timezone("America/New_York"),
    secrets=["OPENAI_DEV", "OPENAI_PROD"],
    timeout_sec=540,
    memory=options.MemoryOption.GB_1,
)
def check_same_proposals(event: scheduler_fn.ScheduledEvent) -> None:
    if not ai_sorting_enabled():
        print("AI_SORTING is not on for this project; nothing to do")
        return
    set_openai_api_key()
    court = current_court(datetime.now(BOSTON).year)
    same_proposal.check_proposals(firestore.client(), court)
