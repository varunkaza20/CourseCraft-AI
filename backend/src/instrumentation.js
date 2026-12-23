// Langfuse tracing. Imported first in server.js; does nothing without keys.
import "dotenv/config"
import { NodeSDK } from "@opentelemetry/sdk-node"
import { LangfuseSpanProcessor } from "@langfuse/otel"

if (process.env.LANGFUSE_SECRET_KEY && process.env.LANGFUSE_PUBLIC_KEY) {
  new NodeSDK({ spanProcessors: [new LangfuseSpanProcessor()] }).start()
  console.log("Langfuse tracing enabled")
}
