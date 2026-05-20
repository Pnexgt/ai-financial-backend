// convert_labels.js

import fs from "fs";
import path from "path";
import csv from "csvtojson";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const csvFilePath = path.join(__dirname, "dataset", "receipts.csv");
const outputPath = path.join(__dirname, "labels.json");

const FILE_COL = "image_name"; // from generated CSV
const AMOUNT_COL = "total";

async function main() {
  try {
    const rows = await csv().fromFile(csvFilePath);

    if (!rows.length) {
      console.error("❌ receipts.csv is empty");
      return;
    }

    console.log("🧾 CSV Columns:", Object.keys(rows[0]));
    console.log("🔎 First row:", rows[0]);

    const labels = rows.map((row) => {
      const rawFile = row[FILE_COL];     // e.g. "composite_image_1.jpg"
      const rawAmount = row[AMOUNT_COL]; // e.g. "0" or "30000"

      const fileName = path.basename(String(rawFile).trim());

      const cleanedAmount = Number(
        String(rawAmount ?? "").replace(/[^0-9.]/g, "")
      );

      return {
        file: fileName, // "composite_image_1.jpg"
        true_amount: Number.isNaN(cleanedAmount) ? null : cleanedAmount,
      };
    });

    fs.writeFileSync(outputPath, JSON.stringify(labels, null, 2));
    console.log(`✅ labels.json created with ${labels.length} entries`);
    console.log("⭐ Example:", labels[0]);
  } catch (err) {
    console.error("Error converting CSV:", err);
  }
}

main();
