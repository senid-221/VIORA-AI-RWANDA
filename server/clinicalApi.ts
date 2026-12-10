import { randomUUID } from "node:crypto";
import { Router, type Request, type Response } from "express";
import { neon } from "@neondatabase/serverless";
import type { VioraUser } from "./googleAuth";

let client: ReturnType<typeof neon> | null = null;
function db() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not configured");
  if (!client) client = neon(process.env.DATABASE_URL);
  return client;
}
function signedIn(req: Request, res: Response): VioraUser | null {
  const user = req.session?.user as VioraUser | undefined;
  if (!user?.id) { res.status(401).json({ error: "Injira muri konti yawe mbere yo gukomeza." }); return null; }
  return user;
}
async function institutionFor(userId: string) {
  const rows = await db()`SELECT id FROM viora_institutions WHERE owner_user_id = ${userId} LIMIT 1`;
  return rows[0]?.id as string | undefined;
}
export async function initializeClinicalDatabase() {
  const sql = db();
  await sql`CREATE TABLE IF NOT EXISTS viora_patients (
    id TEXT PRIMARY KEY,
    institution_id TEXT NOT NULL REFERENCES viora_institutions(id) ON DELETE CASCADE,
    patient_number TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    date_of_birth DATE,
    gender TEXT NOT NULL CHECK (gender IN ('Gabo','Gore','Ikindi','Ntabwo yagaragaje')),
    phone TEXT NOT NULL,
    email TEXT,
    address TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS viora_patients_institution_idx ON viora_patients(institution_id, created_at DESC)`;
  await sql`CREATE TABLE IF NOT EXISTS viora_appointments (
    id TEXT PRIMARY KEY,
    institution_id TEXT NOT NULL REFERENCES viora_institutions(id) ON DELETE CASCADE,
    patient_id TEXT NOT NULL REFERENCES viora_patients(id) ON DELETE CASCADE,
    doctor_id TEXT NOT NULL REFERENCES viora_doctors(id) ON DELETE RESTRICT,
    scheduled_at TIMESTAMPTZ NOT NULL,
    reason TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'Yateganyijwe' CHECK (status IN ('Yateganyijwe','Yemejwe','Yageze','Yarangiye','Yahagaritswe')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS viora_appointments_institution_idx ON viora_appointments(institution_id, scheduled_at)`;
  await sql`CREATE TABLE IF NOT EXISTS viora_visits (
    id TEXT PRIMARY KEY,
    institution_id TEXT NOT NULL REFERENCES viora_institutions(id) ON DELETE CASCADE,
    patient_id TEXT NOT NULL REFERENCES viora_patients(id) ON DELETE CASCADE,
    doctor_id TEXT NOT NULL REFERENCES viora_doctors(id) ON DELETE RESTRICT,
    symptoms TEXT NOT NULL,
    diagnosis TEXT NOT NULL,
    clinical_notes TEXT NOT NULL,
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS viora_visits_patient_idx ON viora_visits(institution_id, patient_id, recorded_at DESC)`;
}
export function createClinicalRouter() {
  const router = Router();
  router.get("/", async (req, res) => {
    const user = signedIn(req, res); if (!user) return;
    try {
      const institutionId = await institutionFor(user.id);
      if (!institutionId) { res.status(403).json({ error: "Banza wandikishe ikigo cyawe." }); return; }
      const sql = db();
      const [patients, appointments, visits] = await Promise.all([
        sql`SELECT id, patient_number, full_name, date_of_birth, gender, phone, email, address, created_at FROM viora_patients WHERE institution_id = ${institutionId} ORDER BY created_at DESC`,
        sql`SELECT a.id, a.scheduled_at, a.reason, a.status, p.id AS patient_id, p.patient_number, p.full_name AS patient_name, d.id AS doctor_id, d.full_name AS doctor_name, d.specialty FROM viora_appointments a JOIN viora_patients p ON p.id = a.patient_id JOIN viora_doctors d ON d.id = a.doctor_id WHERE a.institution_id = ${institutionId} ORDER BY a.scheduled_at DESC LIMIT 250`,
        sql`SELECT v.id, v.symptoms, v.diagnosis, v.clinical_notes, v.recorded_at, p.id AS patient_id, p.patient_number, p.full_name AS patient_name, d.full_name AS doctor_name, d.specialty FROM viora_visits v JOIN viora_patients p ON p.id = v.patient_id JOIN viora_doctors d ON d.id = v.doctor_id WHERE v.institution_id = ${institutionId} ORDER BY v.recorded_at DESC LIMIT 250`,
      ]);
      res.json({ patients, appointments, visits });
    } catch (error) { console.error("Clinical workspace load failed:", error); res.status(500).json({ error: "Ntibyashobotse gufungura dosiye z'ubuvuzi." }); }
  });
  router.post("/patients", async (req, res) => {
    const user = signedIn(req, res); if (!user) return;
    const { fullName, dateOfBirth, gender, phone, email, address } = req.body ?? {};
    if (![fullName, gender, phone, address].every((v) => typeof v === "string" && v.trim())) { res.status(400).json({ error: "Uzuza amazina, igitsina, telefoni na aderesi." }); return; }
    if (!["Gabo","Gore","Ikindi","Ntabwo yagaragaje"].includes(gender) || String(fullName).length > 160 || String(phone).length > 30 || String(address).length > 300) { res.status(400).json({ error: "Hari amakuru atemewe cyangwa arenze urugero." }); return; }
    if (dateOfBirth && !/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) { res.status(400).json({ error: "Itariki y'amavuko ntiyanditse neza." }); return; }
    try {
      const institutionId = await institutionFor(user.id); if (!institutionId) { res.status(403).json({ error: "Banza wandikishe ikigo cyawe." }); return; }
      const id = randomUUID(); const number = `VI-${Date.now().toString().slice(-8)}`;
      const rows = await db()`INSERT INTO viora_patients (id,institution_id,patient_number,full_name,date_of_birth,gender,phone,email,address) VALUES (${id},${institutionId},${number},${fullName.trim()},${dateOfBirth || null},${gender},${phone.trim()},${email?.trim() || null},${address.trim()}) RETURNING id,patient_number,full_name,date_of_birth,gender,phone,email,address,created_at`;
      res.status(201).json({ patient: rows[0] });
    } catch (error) { console.error("Patient registration failed:", error); res.status(500).json({ error: "Ntibyashobotse kwandika umurwayi." }); }
  });
  router.post("/appointments", async (req, res) => {
    const user = signedIn(req, res); if (!user) return;
    const { patientId, doctorId, scheduledAt, reason } = req.body ?? {};
    if (![patientId, doctorId, scheduledAt, reason].every((v) => typeof v === "string" && v.trim())) { res.status(400).json({ error: "Uzuza umurwayi, umuganga, itariki n'impamvu yo kubonana." }); return; }
    const when = new Date(scheduledAt);
    if (Number.isNaN(when.getTime()) || when.getTime() < Date.now() - 60000) { res.status(400).json({ error: "Hitamo igihe kizaza." }); return; }
    try {
      const institutionId = await institutionFor(user.id); if (!institutionId) { res.status(403).json({ error: "Banza wandikishe ikigo cyawe." }); return; }
      const sql = db();
      const valid = await sql`SELECT p.id FROM viora_patients p JOIN viora_doctors d ON d.institution_id = p.institution_id WHERE p.id = ${patientId} AND p.institution_id = ${institutionId} AND d.id = ${doctorId} AND d.status = 'verified' LIMIT 1`;
      if (!valid[0]) { res.status(400).json({ error: "Hitamo umurwayi wo muri iki kigo n'umuganga wemejwe." }); return; }
      const id = randomUUID();
      const rows = await sql`INSERT INTO viora_appointments (id,institution_id,patient_id,doctor_id,scheduled_at,reason) VALUES (${id},${institutionId},${patientId},${doctorId},${when.toISOString()},${reason.trim()}) RETURNING id,scheduled_at,reason,status`;
      res.status(201).json({ appointment: rows[0] });
    } catch (error) { console.error("Appointment create failed:", error); res.status(500).json({ error: "Ntibyashobotse kubika gahunda." }); }
  });
  router.patch("/appointments/:id/status", async (req, res) => {
    const user = signedIn(req, res); if (!user) return;
    const status = req.body?.status;
    if (!["Yemejwe","Yageze","Yarangiye","Yahagaritswe"].includes(status)) { res.status(400).json({ error: "Imiterere wahisemo ntiyemewe." }); return; }
    try {
      const institutionId = await institutionFor(user.id); if (!institutionId) { res.status(403).json({ error: "Banza wandikishe ikigo cyawe." }); return; }
      const rows = await db()`UPDATE viora_appointments SET status = ${status} WHERE id = ${req.params.id} AND institution_id = ${institutionId} RETURNING id,status`;
      if (!rows[0]) { res.status(404).json({ error: "Gahunda ntibonetse." }); return; }
      res.json({ appointment: rows[0] });
    } catch (error) { console.error("Appointment status update failed:", error); res.status(500).json({ error: "Ntibyashobotse guhindura gahunda." }); }
  });
  router.post("/visits", async (req, res) => {
    const user = signedIn(req, res); if (!user) return;
    const { patientId, doctorId, symptoms, diagnosis, clinicalNotes } = req.body ?? {};
    if (![patientId, doctorId, symptoms, diagnosis, clinicalNotes].every((v) => typeof v === "string" && v.trim())) { res.status(400).json({ error: "Uzuza umurwayi, umuganga, ibimenyetso, isuzuma n'inyandiko za muganga." }); return; }
    try {
      const institutionId = await institutionFor(user.id); if (!institutionId) { res.status(403).json({ error: "Banza wandikishe ikigo cyawe." }); return; }
      const sql = db();
      const valid = await sql`SELECT p.id FROM viora_patients p JOIN viora_doctors d ON d.institution_id = p.institution_id WHERE p.id = ${patientId} AND p.institution_id = ${institutionId} AND d.id = ${doctorId} AND d.status = 'verified' LIMIT 1`;
      if (!valid[0]) { res.status(400).json({ error: "Hitamo umurwayi wo muri iki kigo n'umuganga wemejwe." }); return; }
      const id = randomUUID();
      const rows = await sql`INSERT INTO viora_visits (id,institution_id,patient_id,doctor_id,symptoms,diagnosis,clinical_notes) VALUES (${id},${institutionId},${patientId},${doctorId},${symptoms.trim()},${diagnosis.trim()},${clinicalNotes.trim()}) RETURNING id,symptoms,diagnosis,clinical_notes,recorded_at`;
      res.status(201).json({ visit: rows[0] });
    } catch (error) { console.error("Visit create failed:", error); res.status(500).json({ error: "Ntibyashobotse kubika inyandiko z'isuzuma." }); }
  });
  return router;
}
