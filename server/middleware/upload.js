import multer from "multer";
import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOAD_DIR = path.join(__dirname, "..", "uploads");

// Only these image types are allowed, and the extension comes from this list
const ALLOWED_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => {
    // Random name, so nobody can guess or overwrite another file
    cb(null, crypto.randomUUID() + ALLOWED_TYPES[file.mimetype]);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_TYPES[file.mimetype]) {
      return cb(new Error("Only JPG, PNG or WebP images are allowed."));
    }
    cb(null, true);
  },
});

// Wrapper that turns upload errors into friendly JSON messages
export function uploadItemImage(req, res, next) {
  upload.single("image")(req, res, (error) => {
    if (error) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({ message: "Image must be 5 MB or smaller." });
      }
      return res.status(400).json({ message: error.message || "Upload failed." });
    }
    next();
  });
}

// Checks the real first bytes of the saved file (its "magic number"),
// because the type the browser reports can be faked.
export function verifyImageContent(req, res, next) {
  if (!req.file) return next();

  const filePath = path.join(UPLOAD_DIR, req.file.filename);
  const buf = Buffer.alloc(12);
  let fd;
  try {
    fd = fs.openSync(filePath, "r");
    fs.readSync(fd, buf, 0, 12, 0);
  } catch {
    return res.status(400).json({ message: "Could not read the uploaded file." });
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }

  const isJpg = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  const isPng = buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  const isWebp = buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP";

  if (!isJpg && !isPng && !isWebp) {
    fs.unlink(filePath, () => {}); // remove the fake image
    return res.status(400).json({ message: "That file is not a valid image." });
  }
  next();
}