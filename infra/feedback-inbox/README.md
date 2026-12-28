# Feedback inbox

How a bug or idea gets from the website to someone who can act on it.

```
feedback form ──▶ private inbox (GitHub issues) ──a teammate──▶ public issue on codeforboston/maple
  or its chat                │
                             └──a teammate adds "try it"──▶ AI sketch ──▶ preview link ──a teammate──▶ the person
```

A person on the team decides at every arrow after the first. Nothing is posted publicly, built or emailed on its own.

| Piece                     | Where                                                                             |
| ------------------------- | --------------------------------------------------------------------------------- |
| Form and dialog           | `components/feedback/`, on every page and at `/feedback` (`siteFeedback` flag)    |
| Chat that asks and writes | `chat-agent/src/feedbackIntake.ts`, `pages/api/feedback/chat.ts` (`feedbackChat`) |
| Filing the ticket         | `pages/api/feedback/index.ts`, `components/feedback/server/`                      |
| "Try it" workflow         | [`repo/`](repo), copied to the inbox repository                                   |

## Set up the form

The form needs only this part.

1. Create a **private** repository for the inbox. Give access to the people who should read feedback: tickets hold email addresses. The site refuses to file in a public repository.
2. Create a [fine-grained token](https://github.com/settings/personal-access-tokens/new) for that repository alone, with **Issues: Read and write** and nothing else. It expires, so note the date: when it does, the form tells people to email instead.
3. In the site's Vercel project, set `FEEDBACK_GITHUB_REPO` (`owner/name`) and `FEEDBACK_GITHUB_TOKEN`, and redeploy.
4. Turn on `siteFeedback` in `components/featureFlags.ts`.

On a preview with no inbox set, the form shows the ticket it would have filed.

## Set up the chat

Deploy the chat agent with `POST /feedback` (it goes out with any merge that touches `chat-agent/`), then turn on `feedbackChat`. When the chat is off, over budget or failing, the form still works.

## Set up "try it"

1. Copy everything in [`repo/`](repo) to the root of the inbox repository, including `.github`.
2. Create an empty repository for sketches. It holds only copies of MAPLE's public code.
3. Create a Vercel project from it. Set `NEXT_PUBLIC_SKETCH=1` and `NEXT_PUBLIC_ENV_NAME=development`, **and nothing else**. No MAPLE keys belong here: this site runs code written from strangers' suggestions. Turn off Vercel Authentication so the people who sent ideas can open their previews.
4. In the inbox repository's settings, under Secrets and variables, Actions, add:
   - secret `ANTHROPIC_API_KEY`: a key of its own from the Claude Console, in a workspace with a monthly spend limit
   - secret `SKETCH_PUSH_TOKEN`: a fine-grained token for the sketch repository alone, with **Contents: Read and write** and **Deployments: Read**
   - variable `SKETCH_REPO`: `owner/name` of the sketch repository

Each sketch stops at about $3 of AI use.

### What keeps it safe

Tickets are written by strangers, and an AI agent reads them. A teammate reading the ticket first helps but isn't enough, so the workflow assumes a ticket could try to take over the agent:

- The agent can read and edit files in a fresh copy of the public code. It can't run commands or reach the web, and the only key near it is the one that pays for it.
- It never sees the person's email or chat, only the part of the ticket above "Keep in this inbox".
- A separate job with no AI refuses anything outside the front end: no API routes, sign-in, database rules, packages or workflows (`repo/scripts/check-sketch.mjs`). It also lists anything a teammate should look at, such as a link to another website.
- The sketch goes to a repository and a site with no MAPLE keys, under a banner that says it is a sketch.
- Nothing is opened on `codeforboston/maple`.

Test the scripts with `node --test infra/feedback-inbox/repo/scripts/*.test.mjs`.

## Known limits

- The form's daily limits (`components/feedback/server/guard.ts`) are kept in memory, so they slow a flood down rather than stop it.
- GitHub is the only place feedback is kept. If it can't be reached, the form keeps the person's words on screen and offers email.
- The privacy policy and the "How MAPLE Uses AI" page should mention the form and the chat before they are turned on for the public.
