// generate_receipts_from_images.js
// Creates dataset/receipts.csv based on actual files in dataset/PNGImages

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATASET_DIR = path.join(__dirname, "dataset");
const IMAGES_DIR = path.join(DATASET_DIR, "PNGImages");
const CSV_PATH = path.join(DATASET_DIR, "receipts.csv");

async function main() {
  const files = fs.readdirSync(IMAGES_DIR).filter((f) => {
    return /\.(png|jpg|jpeg)$/i.test(f);
  });

  if (!files.length) {
    console.error("❌ No images found in dataset/PNGImages");
    return;
  }

  console.log("🖼 Found images:", files.slice(0, 5), "...");

  // Build CSV content
  let csv = "image_name,total\n";

  // For now, set total = 0 (you can edit later in Excel)
  for (const file of files) {
    csv += `${file},0\n`;
  }

  fs.writeFileSync(CSV_PATH, csv);
  console.log(`✅ receipts.csv created at ${CSV_PATH}`);
  console.log("   Example line:", files[0] + ",0");
}

main().catch((e) => console.error(e));
