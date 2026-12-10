import "dotenv/config";
import express from "express";
import path from "node:path";
import { createHash } from "node:crypto";
import type { Request, Response, NextFunction, Router } from "express";
import { createVioraApiRouter } from "./server/vioraApi.ts";
import { createVioraStore } from "./server/vioraStore.ts";
import { requireFirebaseUser } from "./server/firebaseAuth.ts";

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

async function startServer() {
  const app = express();
  app.use((_req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", process.env.APP_URL ?? "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization");
    if (_req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Health status is public so the client can discover API availability before sign-in.
  app.get("/api/v1/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      authConfigured: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()),
    });
  });

  // Every patient-data endpoint requires a verified Firebase ID token.
  const userRouters = new Map<string, Router>();
  app.use("/api/v1", requireFirebaseUser, (req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.firebaseUser as { uid: string; phoneNumber?: string | null; displayName?: string | null } | undefined;
    if (!user?.uid) {
      res.status(401).json({ error: "Sign in is required." });
      return;
    }
    let router = userRouters.get(user.uid);
    if (!router) {
      const safeId = createHash("sha256").update(user.uid).digest("hex");
      const storePath = path.resolve(process.cwd(), ".viora-data", `${safeId}.json`);
      const store = createVioraStore({ storePath });
      const accountName = user.displayName || user.phoneNumber || "Viora Member";
      store.updateProfile({ name: accountName });
      router = createVioraApiRouter({ store });
      userRouters.set(user.uid, router);
    }
    router(req, res, next);
  });

  if (isProd) {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Viora AI listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
