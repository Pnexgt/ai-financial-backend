import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import billsRouter from "./routes/bills.js";
import mlRouter from "./routes/ml.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(cors());
app.use(express.json());

// static for debug if needed
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// health check
app.get("/", (_req, res) => {
  res.json({ status: "ok", message: "Bill AI backend running with ML capabilities" });
});

// bill analyzer routes
app.use("/api/bills", billsRouter);

// ML routes
app.use("/api/ml", mlRouter);

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Bill AI backend running on http://localhost:${PORT}`);
});
