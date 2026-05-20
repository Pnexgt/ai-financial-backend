// evaluate_dataset.js  (ES module; uses your live backend API)

import fs from "fs";
import path from "path";
import fetch from "node-fetch";
import FormData from "form-data";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// dataset folders
const DATASET_DIR = path.join(__dirname, "dataset");
const IMAGES_DIR = path.join(DATASET_DIR, "PNGImages");

// labels.json (from convert_labels.js)
const LABELS_PATH = path.join(__dirname, "labels.json");

// your existing backend endpoint
const API_URL = "http://localhost:5000/api/bills/analyze";

async function analyzeOne(filePath) {
  const form = new FormData();
  form.append("bill", fs.createReadStream(filePath));

  const res = await fetch(API_URL, { method: "POST", body: form });

  if (!res.ok) {
    throw new Error(`API error: ${res.status}`);
  }

  const data = await res.json();
  return data.amount ?? 0; // your backend returns { amount, ... }
}

async function main() {
  const labels = JSON.parse(fs.readFileSync(LABELS_PATH, "utf8"));

  let TP = 0;
  let FP = 0;
  let FN = 0;
  const results = [];

  for (const item of labels) {
    if (!item.file) {
      console.warn("⚠️ Label without 'file', skipping:", item);
      continue;
    }

    const filePath = path.join(IMAGES_DIR, item.file); // PNGImages/0.png

    if (!fs.existsSync(filePath)) {
      console.warn("⚠️ Image not found, skipping:", filePath);
      continue;
    }

    console.log("🔍 Analyzing", item.file);

    try {
      const predicted = await analyzeOne(filePath);
      const truth = Number(item.true_amount);

      if (truth == null || Number.isNaN(truth)) {
        console.warn("⚠️ No valid true_amount for", item.file, "skipping");
        continue;
      }

      const predRounded = Number(predicted.toFixed(2));
      const truthRounded = Number(truth.toFixed(2));

      let correct = false;
      if (predRounded === truthRounded) {
        TP++;
        correct = true;
      } else if (predicted === 0 || predicted == null) {
        FN++;
      } else {
        FP++;
      }

      results.push({
        file: item.file,
        true_amount: truth,
        predicted_amount: predicted,
        correct,
      });
    } catch (err) {
      console.error("❌ Error on", item.file, ":", err.message);
    }
  }

  const denomAcc = TP + FP + FN || 1;
  const accuracy = (TP / denomAcc) * 100;
  const precision = TP / (TP + FP || 1);
  const recall = TP / (TP + FN || 1);
  const f1 = (2 * precision * recall) / ((precision + recall) || 1);

  console.log("\n=== Evaluation Results ===");
  console.log(`TP: ${TP}, FP: ${FP}, FN: ${FN}`);
  console.log(`Accuracy:  ${accuracy.toFixed(2)}%`);
  console.log(`Precision: ${precision.toFixed(2)}`);
  console.log(`Recall:    ${recall.toFixed(2)}`);
  console.log(`F1 Score:  ${f1.toFixed(2)}`);

  fs.writeFileSync(
    path.join(DATASET_DIR, "results.json"),
    JSON.stringify(results, null, 2)
  );
  console.log("📄 Detailed results saved to dataset/results.json");
}

main().catch((e) => console.error(e));
