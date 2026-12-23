import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import authRoutes from "./routes/auth.route.js";
import taskRoutes from "./routes/task.route.js";
import { errorHandler, notFound } from "./middleware/error.js";

const app = express();

// Render terminates TLS at a proxy; without this every client shares one IP.
app.set("trust proxy", 1);

app.use(helmet());
app.use(express.json({ limit: "20kb" }));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api", notFound);

if (process.env.NODE_ENV === "production") {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const dist = path.join(here, "../frontend/dist");
  app.use(express.static(dist));
  app.get("/{*path}", (req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.use(errorHandler);

export default app;
