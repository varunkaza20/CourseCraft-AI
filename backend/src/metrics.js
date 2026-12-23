// Prometheus metrics, served at /metrics
import client from "prom-client"

client.collectDefaultMetrics()

const httpDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration",
  labelNames: ["method", "route", "status"],
  buckets: [0.05, 0.1, 0.3, 1, 3, 10, 30, 60]
})
export const llmDuration = new client.Histogram({
  name: "llm_request_duration_seconds",
  help: "Groq call duration",
  labelNames: ["operation"],
  buckets: [0.5, 1, 2, 5, 10, 20, 40, 80]
})
export const llmTokens = new client.Counter({
  name: "llm_tokens_total", help: "Tokens used", labelNames: ["operation", "type"]
})
export const llmErrors = new client.Counter({
  name: "llm_errors_total", help: "Failed Groq calls", labelNames: ["operation", "status"]
})

export function metricsMiddleware(req, res, next) {
  const stop = httpDuration.startTimer({ method: req.method })
  res.on("finish", () => stop({
    // route pattern, not the raw URL, so ids don't create new series
    route: req.route ? req.baseUrl + req.route.path : "unmatched",
    status: res.statusCode
  }))
  next()
}

export async function metricsHandler(req, res) {
  const token = process.env.METRICS_TOKEN
  const allowed = token
    ? req.headers.authorization === `Bearer ${token}`
    : process.env.NODE_ENV !== "production"
  if (!allowed) return res.status(404).end()
  res.set("Content-Type", client.register.contentType)
  res.send(await client.register.metrics())
}
