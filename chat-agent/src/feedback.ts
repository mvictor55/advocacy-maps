/**
 * The feedback chat's model calls (src/feedbackIntake.ts holds its rules). Open to people who aren't
 * signed in, so it counts against a monthly budget of its own as well as the chat's overall one,
 * and the site falls back to its plain form when either is used up. Nothing is stored here: the
 * browser sends the conversation with each turn, and it is kept only if the person files it.
 */
import type { BaseChatModel } from "@langchain/core/language_models/chat_models"
import { HumanMessage, SystemMessage } from "@langchain/core/messages"
import { ChatVertexAI } from "@langchain/google-vertexai"
import * as db from "./db"
import { runIntake, type IntakeInput, type IntakeReply } from "./feedbackIntake"

/** The usage table row the feedback chat counts against, whoever is writing. */
export const FEEDBACK_USAGE_ID = "ask-maple-feedback"

export class FeedbackBudgetError extends Error {
  constructor() {
    super("The monthly budget for the feedback chat has been reached")
  }
}

export type FeedbackDeps = {
  db: db.Queryable
  model: BaseChatModel
  /** Tokens per month for all feedback chats together. */
  monthlyBudget: number
  /** The chat's overall cap, which feedback chats also count toward. */
  globalMonthlyBudget: number
}

export async function feedbackTurn(
  deps: FeedbackDeps,
  input: IntakeInput
): Promise<IntakeReply> {
  const cap =
    (await db.monthTokens(deps.db, FEEDBACK_USAGE_ID)) >= deps.monthlyBudget
      ? "feedback"
      : (await db.monthTokens(deps.db, null)) >= deps.globalMonthlyBudget
      ? "global"
      : null
  if (cap) {
    db.logCapReached(cap)
    throw new FeedbackBudgetError()
  }
  return runIntake(input, async (system, prompt) => {
    const reply = await deps.model.invoke([
      new SystemMessage(system),
      new HumanMessage(prompt)
    ])
    const tokens = reply.usage_metadata?.total_tokens ?? 0
    if (tokens > 0)
      await db
        .addUsage(deps.db, FEEDBACK_USAGE_ID, tokens)
        .catch(err => console.error("usage write failed", err))
    return reply.text
  })
}

/** Gemini on Vertex AI, asked for JSON. Same model as the chat. */
export function feedbackServiceFromEnv(pool: db.Queryable) {
  if (!process.env.CHAT_MODEL) throw new Error("CHAT_MODEL is not set")
  const deps: FeedbackDeps = {
    db: pool,
    model: new ChatVertexAI({
      model: process.env.CHAT_MODEL,
      location: process.env.VERTEX_LOCATION ?? "global",
      platformType: "gcp",
      responseMimeType: "application/json"
    }),
    monthlyBudget: Number(
      process.env.FEEDBACK_MONTHLY_TOKEN_BUDGET ?? 1_000_000
    ),
    globalMonthlyBudget: Number(
      process.env.GLOBAL_MONTHLY_TOKEN_BUDGET ?? 2_000_000
    )
  }
  return (input: IntakeInput) => feedbackTurn(deps, input)
}
