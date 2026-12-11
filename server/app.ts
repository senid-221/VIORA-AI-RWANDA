import "dotenv/config";
import express from "express";
import path from "node:path";
import { createHash } from "node:crypto";
import cookieSession from "cookie-session";
import type { Request, Response, NextFunction, Router } from "express";
import { createVioraApiRouter } from "./vioraApi.ts";
import { createVioraStore } from "./vioraStore.ts";
import { finishGoogleOAuth, getCurrentUser, initializeAuthDatabase, logoutUser, requireGoogleUser, startGoogleOAuth } from "./googleAuth.ts";
import { createInstitutionRouter, initializeInstitutionDatabase } from "./institutionApi.ts";

export async function createApp() {
  const app = express();
  const isProd = process.env.NODE_ENV === "production" || process.env.VERCEL === "1";
  app.set("trust proxy", 1);
  app.use(cookieSession({
    name: "viora_session",
    keys: [process.env.SESSION_SECRET || "local-development-only-change-this-secret"],
    maxAge: 7 * 24 * 60 * 60 * 1000,
    httpOnly: true,
    secure: isProd,
    sameSite: "lax",
  }));
  app.use(express.json({ limit: "1mb" }));
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const allowedOrigin = process.env.APP_URL;
    if (origin && allowedOrigin && origin === allowedOrigin) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Access-Control-Allow-Credentials", "true");
      res.setHeader("Vary", "Origin");
    }
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
    if (req.method === "OPTIONS") { res.sendStatus(204); return; }
    next();
  });

  const databaseConfigured = Boolean(process.env.DATABASE_URL?.trim());
  if (databaseConfigured) {
    await initializeAuthDatabase();
    await initializeInstitutionDatabase();
  }

  app.get("/api/auth/google", (_req, res, next) => {
    if (!databaseConfigured) { res.status(503).send("Account service is not configured yet."); return; }
    next();
  }, startGoogleOAuth);
  app.get("/api/auth/google/callback", (_req, res, next) => {
    if (!databaseConfigured) { res.status(503).send("Account service is not configured yet."); return; }
    next();
  }, finishGoogleOAuth);
  app.get("/api/auth/me", getCurrentUser);
  app.post("/api/auth/logout", logoutUser);
  app.use("/api/institution", requireGoogleUser, (_req, res, next) => {
    if (!databaseConfigured) { res.status(503).json({ error: "Database is not configured." }); return; }
    next();
  }, createInstitutionRouter());

  app.get("/api/v1/health", (_req: Request, res: Response) => {
    res.json({
      status: "ok",
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      authConfigured: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_CALLBACK_URL && databaseConfigured && process.env.SESSION_SECRET),
      databaseConfigured,
      database: databaseConfigured ? "neon-postgresql" : "not-configured",
    });
  });

  // User wellness data still uses a temporary per-instance store until its Neon migration is completed.
  const userRouters = new Map<string, Router>();
  app.use("/api/v1", requireGoogleUser, (req: Request, res: Response, next: NextFunction) => {
    const user = res.locals.authUser as { id: string; name?: string } | undefined;
    if (!user?.id) { res.status(401).json({ error: "Sign in is required." }); return; }
    let router = userRouters.get(user.id);
    if (!router) {
      const safeId = createHash("sha256").update(user.id).digest("hex");
      const storePath = path.resolve(process.cwd(), ".viora-data", `${safeId}.json`);
      const store = createVioraStore({ storePath });
      store.updateProfile({ name: user.name || "Viora Member" });
      router = createVioraApiRouter({ store });
      userRouters.set(user.id, router);
    }
    router(req, res, next);
  });

  if (isProd && process.env.VERCEL !== "1") {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => { res.sendFile(path.join(distDir, "index.html")); });
  } else if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: "spa" });
    app.use(vite.middlewares);
  }
  return app;
}
