import fs from "node:fs";
import path from "node:path";
import express from "express";
import multer from "multer";
import { createServer as createViteServer } from "vite";

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const UPLOADS_DIR = path.resolve(ROOT_DIR, "uploads", "videos");
const PUBLIC_VIDEOS_DIR = path.resolve(ROOT_DIR, "public", "videos");
const FIREBASE_CONFIG_PATH = path.resolve(ROOT_DIR, "firebase-applet-config.json");

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_VIDEOS_DIR, { recursive: true });

const ALLOWED_ADMIN_EMAILS = new Set([
  "shiyansab40@gmail.com",
  "shiyansab486@gmail.com",
]);

function getFirebaseApiKey(): string | null {
  try {
    if (!fs.existsSync(FIREBASE_CONFIG_PATH)) return null;
    const raw = JSON.parse(fs.readFileSync(FIREBASE_CONFIG_PATH, "utf8")) as { apiKey?: string };
    return raw.apiKey || null;
  } catch {
    return null;
  }
}

async function verifyAdminBearer(req: express.Request): Promise<{ uid: string; email: string } | null> {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) return null;
  const idToken = authHeader.slice("Bearer ".length).trim();
  if (!idToken) return null;

  const apiKey = getFirebaseApiKey();
  if (!apiKey) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      },
    );
    if (!resp.ok) return null;
    const payload = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = payload.users?.[0];
    if (!user?.localId || !user?.email || !user.emailVerified) return null;
    if (!ALLOWED_ADMIN_EMAILS.has(user.email.toLowerCase())) return null;
    return { uid: user.localId, email: user.email };
  } catch {
    return null;
  }
}

function sanitizeMp4Name(name: string): string {
  const base = name.replace(/\.mp4$/i, "").toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "");
  return `${(base || "video").slice(0, 72)}.mp4`;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const slotParam = typeof req.body?.slotNumber === "string" ? req.body.slotNumber.padStart(2, "0") : "";
    const stamp = Date.now();
    const safe = sanitizeMp4Name(file.originalname || `video-${slotParam || "clip"}.mp4`);
    const prefix = slotParam && /^\d{1,3}$/.test(slotParam) ? `slot-${slotParam}-` : "";
    cb(null, `${prefix}${stamp}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500MB max MP4 upload
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const isMp4 = file.mimetype === "video/mp4" || ext === ".mp4";
    if (!isMp4) {
      cb(new Error("Only .mp4 video files (video/mp4) are accepted."));
      return;
    }
    cb(null, true);
  },
});

function streamMp4File(filePath: string, req: express.Request, res: express.Response) {
  if (!fs.existsSync(filePath)) {
    res.status(404).json({ error: "MP4 video file not found" });
    return;
  }
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  res.setHeader("Accept-Ranges", "bytes");
  res.setHeader("Content-Type", "video/mp4");
  res.setHeader("Cache-Control", "public, max-age=3600");

  if (range) {
    const match = /bytes=(\d+)-(\d*)/.exec(range);
    if (!match) {
      res.status(416).end();
      return;
    }
    const start = Number(match[1]);
    const end = match[2] ? Math.min(Number(match[2]), fileSize - 1) : fileSize - 1;
    if (start >= fileSize || end < start) {
      res.status(416).setHeader("Content-Range", `bytes */${fileSize}`).end();
      return;
    }
    const chunkSize = end - start + 1;
    res.status(206);
    res.setHeader("Content-Range", `bytes ${start}-${end}/${fileSize}`);
    res.setHeader("Content-Length", String(chunkSize));
    fs.createReadStream(filePath, { start, end }).pipe(res);
  } else {
    res.status(200);
    res.setHeader("Content-Length", String(fileSize));
    fs.createReadStream(filePath).pipe(res);
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Stream uploaded MP4 files with HTTP 206 Range support for always-on playback
  app.get("/uploads/videos/:fileName", (req, res) => {
    const raw = path.basename(req.params.fileName || "");
    if (!raw.toLowerCase().endsWith(".mp4") || !/^[a-zA-Z0-9._-]+\.mp4$/i.test(raw)) {
      res.status(400).json({ error: "Invalid MP4 filename" });
      return;
    }
    streamMp4File(path.join(UPLOADS_DIR, raw), req, res);
  });

  // Upload MP4 file (admin authenticated via Firebase ID token)
  app.post("/api/videos/upload", async (req, res) => {
    const admin = await verifyAdminBearer(req);
    if (!admin) {
      res.status(401).json({ error: "Unauthorized: Sign in as an authorized admin to upload MP4 files." });
      return;
    }

    upload.single("video")(req, res, (err) => {
      if (err) {
        res.status(400).json({ error: err instanceof Error ? err.message : "Upload failed" });
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: "No MP4 file provided." });
        return;
      }
      const fileName = req.file.filename;
      res.json({
        fileName,
        videoUrl: `/uploads/videos/${fileName}`,
        mimeType: "video/mp4",
        fileSize: req.file.size,
      });
    });
  });

  // Delete an uploaded MP4 file from disk (admin authenticated)
  app.delete("/api/videos/file/:fileName", async (req, res) => {
    const admin = await verifyAdminBearer(req);
    if (!admin) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const raw = path.basename(req.params.fileName || "");
    if (!raw.toLowerCase().endsWith(".mp4") || !/^[a-zA-Z0-9._-]+\.mp4$/i.test(raw)) {
      res.status(400).json({ error: "Invalid MP4 filename" });
      return;
    }
    const target = path.join(UPLOADS_DIR, raw);
    if (fs.existsSync(target)) {
      fs.unlinkSync(target);
    }
    res.json({ ok: true });
  });

  // List any static MP4 files placed directly in /public/videos
  app.get("/api/videos/local-files", (_req, res) => {
    try {
      const files = fs
        .readdirSync(PUBLIC_VIDEOS_DIR)
        .filter((f) => f.toLowerCase().endsWith(".mp4"))
        .sort();
      res.json({ files });
    } catch {
      res.json({ files: [] });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
