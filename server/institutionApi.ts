import { randomUUID } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { neon } from "@neondatabase/serverless";
import type { VioraUser } from "./googleAuth";

let sqlClient: ReturnType<typeof neon> | null = null;
function sql() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  if (!sqlClient) sqlClient = neon(process.env.DATABASE_URL);
  return sqlClient;
}
function owner(req: Request, res: Response): VioraUser | null {
  const user = req.session?.user as VioraUser | undefined;
  if (!user?.id) { res.status(401).json({ error: "Sign in is required." }); return null; }
  return user;
}
export async function initializeInstitutionDatabase() {
  const db = sql();
  await db`CREATE TABLE IF NOT EXISTS viora_institutions (
    id TEXT PRIMARY KEY,
    owner_user_id TEXT NOT NULL UNIQUE REFERENCES viora_users(id) ON DELETE CASCADE,
    institution_name TEXT NOT NULL,
    facility_type TEXT NOT NULL,
    license_number TEXT NOT NULL UNIQUE,
    district TEXT NOT NULL,
    address TEXT NOT NULL,
    phone TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_verification' CHECK (status IN ('pending_verification','verified','rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await db`CREATE TABLE IF NOT EXISTS viora_doctors (
    id TEXT PRIMARY KEY,
    institution_id TEXT NOT NULL REFERENCES viora_institutions(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    qualifications TEXT NOT NULL,
    education TEXT NOT NULL,
    registration_number TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_review' CHECK (status IN ('pending_review','verified','rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await db`CREATE INDEX IF NOT EXISTS viora_doctors_institution_idx ON viora_doctors(institution_id)`;
}
export function createInstitutionRouter() {
  const router = Router();
  router.get("/", async (req, res) => {
    const user = owner(req, res); if (!user) return;
    try {
      const db = sql();
      const institutions = await db`SELECT id, institution_name, facility_type, license_number, district, address, phone, status, created_at FROM viora_institutions WHERE owner_user_id = ${user.id} LIMIT 1`;
      const institution = institutions[0] ?? null;
      if (!institution) { res.json({ institution: null, doctors: [] }); return; }
      const doctors = await db`SELECT id, full_name, specialty, qualifications, education, registration_number, phone, status, created_at FROM viora_doctors WHERE institution_id = ${institution.id} ORDER BY created_at DESC`;
      res.json({ institution, doctors });
    } catch (error) {
      console.error("Institution dashboard load failed:", error);
      res.status(500).json({ error: "Could not load institution dashboard." });
    }
  });
  router.post("/register", async (req, res) => {
    const user = owner(req, res); if (!user) return;
    const { institutionName, facilityType, licenseNumber, district, address, phone } = req.body ?? {};
    if (![institutionName, facilityType, licenseNumber, district, address, phone].every((v) => typeof v === "string" && v.trim().length > 0)) {
      res.status(400).json({ error: "Please complete all institution registration fields." }); return;
    }
    if (String(institutionName).length > 160 || String(licenseNumber).length > 80 || String(phone).length > 30) {
      res.status(400).json({ error: "One or more fields exceed the allowed length." }); return;
    }
    try {
      const db = sql();
      const id = randomUUID();
      const rows = await db`INSERT INTO viora_institutions
        (id, owner_user_id, institution_name, facility_type, license_number, district, address, phone)
        VALUES (${id}, ${user.id}, ${String(institutionName).trim()}, ${String(facilityType).trim()}, ${String(licenseNumber).trim()}, ${String(district).trim()}, ${String(address).trim()}, ${String(phone).trim()})
        RETURNING id, institution_name, facility_type, license_number, district, address, phone, status, created_at`;
      res.status(201).json({ institution: rows[0], doctors: [] });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("unique") || message.includes("duplicate")) { res.status(409).json({ error: "This institution account or license number is already registered." }); return; }
      console.error("Institution registration failed:", error);
      res.status(500).json({ error: "Institution registration could not be completed." });
    }
  });
  router.post("/doctors", async (req, res) => {
    const user = owner(req, res); if (!user) return;
    const { fullName, specialty, qualifications, education, registrationNumber, phone } = req.body ?? {};
    if (![fullName, specialty, qualifications, education, registrationNumber, phone].every((v) => typeof v === "string" && v.trim().length > 0)) {
      res.status(400).json({ error: "Please complete all doctor information fields." }); return;
    }
    try {
      const db = sql();
      const institutions = await db`SELECT id FROM viora_institutions WHERE owner_user_id = ${user.id} LIMIT 1`;
      if (!institutions[0]) { res.status(403).json({ error: "Register your healthcare institution before adding doctors." }); return; }
      const id = randomUUID();
      const rows = await db`INSERT INTO viora_doctors
        (id, institution_id, full_name, specialty, qualifications, education, registration_number, phone)
        VALUES (${id}, ${institutions[0].id}, ${String(fullName).trim()}, ${String(specialty).trim()}, ${String(qualifications).trim()}, ${String(education).trim()}, ${String(registrationNumber).trim()}, ${String(phone).trim()})
        RETURNING id, full_name, specialty, qualifications, education, registration_number, phone, status, created_at`;
      res.status(201).json({ doctor: rows[0] });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("unique") || message.includes("duplicate")) { res.status(409).json({ error: "This professional registration number is already registered." }); return; }
      console.error("Doctor registration failed:", error);
      res.status(500).json({ error: "Doctor registration could not be completed." });
    }
  });
  return router;
}
