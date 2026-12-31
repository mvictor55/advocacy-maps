"""One question to OpenAI's model, answered as JSON."""

import json
from typing import Callable

# The same model as the summaries (llm_functions.py).
MODEL = "gpt-4o-mini"

# A question's instructions and its text, and the answer.
Ask = Callable[[str, str], dict]


class NoAnswer(Exception):
    """The model gave no answer that can be used."""


def ask_openai(instructions: str, text: str, model: str = MODEL) -> dict:
    """Reads the key from OPENAI_API_KEY, as the rest of this folder does."""
    # Read here, so that the tests and the law finder need no OpenAI.
    from openai import OpenAI

    answer = OpenAI(max_retries=4, timeout=120).chat.completions.create(
        model=model,
        temperature=0,
        response_format={"type": "json_object"},
        messages=[
            {"role": "system", "content": instructions},
            {"role": "user", "content": text},
        ],
    )
    try:
        found = json.loads(answer.choices[0].message.content or "")
    except ValueError as error:
        raise NoAnswer("The answer is no JSON") from error
    if not isinstance(found, dict):
        raise NoAnswer("The answer is no JSON object")
    return found
