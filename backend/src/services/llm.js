// One place for every Groq call: model choice, token budget, tracing, metrics.
import Groq from "groq-sdk"
import { startObservation } from "@langfuse/tracing"
import config from "../config/env.js"
import { llmDuration, llmTokens, llmErrors } from "../metrics.js"

const groq  = new Groq({ apiKey: config.groqApiKey })
const MODEL = process.env.GROQ_MODEL || "openai/gpt-oss-120b"
// Groq's free plan allows 8000 tokens per minute, counting prompt + max_tokens
const TPM   = Number(process.env.GROQ_TPM_LIMIT) || 8000

export async function complete(name, { max_tokens, ...params }) {
  const promptEstimate = Math.ceil(JSON.stringify(params.messages).length / 4)
  const budget = Math.max(512, Math.min(max_tokens, TPM - promptEstimate - 300))
  const request = {
    ...params,
    model: MODEL,
    max_completion_tokens: budget,
    ...(MODEL.startsWith("openai/gpt-oss") && { reasoning_effort: "low" })
  }

  const generation = startObservation(
    name,
    { model: MODEL, input: request.messages },
    { asType: "generation" }
  )
  const stopTimer = llmDuration.startTimer({ operation: name })
  try {
    const response = await groq.chat.completions.create(request)
    const usage = response.usage || {}
    llmTokens.inc({ operation: name, type: "input" },  usage.prompt_tokens || 0)
    llmTokens.inc({ operation: name, type: "output" }, usage.completion_tokens || 0)
    generation.update({
      output: response.choices[0].message.content,
      usageDetails: { input: usage.prompt_tokens || 0, output: usage.completion_tokens || 0 }
    })
    return response
  } catch (err) {
    llmErrors.inc({ operation: name, status: String(err.status || "network") })
    generation.update({ level: "ERROR", statusMessage: err.message })
    throw err
  } finally {
    stopTimer()
    generation.end()
  }
}
