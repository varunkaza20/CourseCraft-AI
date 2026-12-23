import express       from "express"
import cors          from "cors"
import helmet        from "helmet"
import authRoutes    from "./routes/auth.routes.js"
import curriculumRoutes from "./routes/curriculum.routes.js"
import courseRoutes  from "./routes/course.routes.js"
import outcomeRoutes from "./routes/outcome.routes.js"
import programRoutes from "./routes/program.routes.js"
import chatbotRoutes from "./routes/chatbot.routes.js"
import errorMiddleware  from "./middleware/error.middleware.js"
import config        from "./config/env.js"
import { metricsMiddleware, metricsHandler } from "./metrics.js"

const app = express()

app.use(helmet())

// Only the listed frontends may call the API (comma-separated)
app.use(cors({ origin: config.frontendUrl.split(","), credentials: true }))
app.use(express.json())
app.use(metricsMiddleware)
app.get("/metrics", metricsHandler)

app.get("/api/health", (req, res) =>
  res.json({ status: "ok", timestamp: new Date().toISOString() })
)


app.use("/api/auth",       authRoutes)
app.use("/api/curriculum", curriculumRoutes)
app.use("/api/courses",    courseRoutes)
app.use("/api/outcomes",   outcomeRoutes)
app.use("/api/programs",   programRoutes)
app.use("/api/chatbot",    chatbotRoutes)

app.use(errorMiddleware)

export default app
