"""The switches of the Python functions.

Set for each project in `llm/.env.<project>`, as the TypeScript functions' are in
`functions/.env.<project>`. Anything but "on" is off.
"""

import os


def ai_sorting_enabled() -> bool:
    """Whether AI picks the sub-issues of new bills (pick_sub_issues.py) and
    checks which matching bills are about different subjects, and how the rest
    differ (same_proposal.py).
    Off, neither reads, asks or writes anything."""
    return os.environ.get("AI_SORTING") == "on"
