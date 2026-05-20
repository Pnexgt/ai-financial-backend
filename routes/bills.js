import express from "express";
import multer from "multer";
import fs from "fs";
import path from "path";
import Tesseract from "tesseract.js";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

const router = express.Router();

// Allowed upload types
const ALLOWED_TYPES = ["image/png", "image/jpeg", "application/pdf"];

// helper: extract first decimal number from a line
function extractNumber(line) {
  const m = line.match(/([\d,]+\.\d{1,2})/);
  if (!m) return null;
  return parseFloat(m[1].replace(/,/g, ""));
}

router.post("/analyze", upload.single("bill"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: "No file uploaded" });
  }

  const { mimetype, originalname, path: filePath } = req.file;

  if (!ALLOWED_TYPES.includes(mimetype)) {
    fs.unlink(filePath, () => {});
    return res.status(415).json({
      error: "Unsupported file type. Please upload PNG, JPG, or PDF.",
    });
  }

  console.log("📄 Analyzing:", originalname, "type:", mimetype);

  let text = "";

  try {
    const result = await Tesseract.recognize(filePath, "eng", {
      logger: (m) => console.log(m),
    });
    text = result.data.text || "";
  } catch (err) {
    console.error("OCR error:", err);
  } finally {
    fs.unlink(filePath, () => {});
  }

  console.log("📝 OCR snippet:", text.slice(0, 200));

  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  // ---------- DESCRIPTION ----------
  let description =
    lines.find((l) => /market|supermarket|store|mart|inc\.?|ltd\.?/i.test(l)) ||
    lines[0] ||
    "Bill Payment";

  // ---------- CATEGORY ----------
  let category = "Other";
  if (/supermarket|market|grocery|store/i.test(text)) {
    category = "Food";
  }

  // ---------- SUBTOTAL / GST / TOTAL ----------
  let subtotal = null;
  let gst = null;
  let total = null;

  // 1️⃣ First pass: subtotal, tax, total
  for (const line of lines) {
    const lower = line.toLowerCase();

    // subtotal line
    if (lower.includes("subtotal")) {
      const n = extractNumber(line);
      if (n !== null) subtotal = n;
      continue;
    }

    // tax / gst line
    if (lower.includes("tax") || lower.includes("gst")) {
      const n = extractNumber(line);
      if (n !== null) gst = n;
      continue;
    }

    // final total line – has "total" but not "sub" or "tax"
    if (
      lower.includes("total") &&
      !lower.includes("subtotal") &&
      !lower.includes("tax")
    ) {
      const n = extractNumber(line);
      if (n !== null) {
        // use the last matching "total" line (usually final payable)
        total = n;
      }
    }
  }

  // 2️⃣ Second pass: if still no total, look for "amount" variants
  if (!total) {
    for (const line of lines) {
      const lower = line.toLowerCase();

      // skip table headers like "qty description unit price amount"
      if (
        lower.includes("qty") &&
        lower.includes("description") &&
        lower.includes("amount")
      ) {
        continue;
      }

      // candidate amount lines
      if (
        lower.includes("net amount") ||
        lower.includes("amount payable") ||
        lower.includes("total amount") ||
        lower.includes("amount due") ||
        (lower.includes("amount") && !lower.includes("unit price"))
      ) {
        const n = extractNumber(line);
        if (n !== null) {
          total = n;
        }
      }
    }
  }

  // fallback: subtotal + gst
  if (!total && subtotal && gst) {
    total = subtotal + gst;
  }

  // fallback: at least use subtotal
  if (!total && subtotal) {
    total = subtotal;
  }

  // ---------- DATE ----------
  let date = new Date().toISOString().slice(0, 10);
  const match1 = text.match(/(\d{2})[./-](\d{2})[./-](\d{4})/); // dd-mm-yyyy
  const match2 = text.match(/(\d{4})[./-](\d{2})[./-](\d{2})/); // yyyy-mm-dd

  if (match1) {
    const [, dd, mm, yyyy] = match1;
    date = `${yyyy}-${mm}-${dd}`;
  } else if (match2) {
    const [, yyyy, mm, dd] = match2;
    date = `${yyyy}-${mm}-${dd}`;
  }

  const type = "expense";

  const response = {
    description,
    subtotal: subtotal ?? 0,
    gst: gst ?? 0,
    amount: total ?? 0, // final payable
    category,
    date,
    type,
  };

  console.log("✅ Parsed bill:", response);
  return res.json(response);
});

export default router;
