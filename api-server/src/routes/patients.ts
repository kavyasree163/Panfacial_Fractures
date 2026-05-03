import { Router, type IRouter } from "express";
import { db, patientsTable, scansTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { tokens } from "./auth.js";

const router: IRouter = Router();

function generateUid(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function generatePatientId(): string {
  const num = Math.floor(Math.random() * 90000) + 10000;
  return `PAT-${num}`;
}

function requireAuth(req: any, res: any): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) {
    res.status(401).json({ error: "unauthorized", message: "No token provided" });
    return null;
  }
  const token = authHeader.slice(7);
  const userId = tokens.get(token);
  if (!userId) {
    res.status(401).json({ error: "unauthorized", message: "Invalid token" });
    return null;
  }
  return userId;
}

router.get("/", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const patients = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.doctorId, userId))
    .orderBy(desc(patientsTable.createdAt));

  const patientsWithCount = await Promise.all(
    patients.map(async (p) => {
      const scans = await db.select().from(scansTable).where(eq(scansTable.patientId, p.uid));
      return {
        id: p.uid,
        patientId: p.patientId,
        fullName: p.fullName,
        age: p.age,
        gender: p.gender,
        dateOfBirth: p.dateOfBirth,
        contactNumber: p.contactNumber,
        medicalHistory: p.medicalHistory,
        injuryDate: p.injuryDate,
        injuryMechanism: p.injuryMechanism,
        createdAt: p.createdAt?.toISOString(),
        scanCount: scans.length,
      };
    })
  );
  return res.json(patientsWithCount);
});

router.post("/", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { fullName, age, gender, dateOfBirth, contactNumber, medicalHistory, injuryDate, injuryMechanism } = req.body;
  if (!fullName) {
    return res.status(400).json({ error: "validation", message: "Full name is required" });
  }
  const uid = generateUid();
  const patientId = generatePatientId();
  const [patient] = await db.insert(patientsTable).values({
    uid,
    patientId,
    fullName,
    age: age || null,
    gender: gender || null,
    dateOfBirth: dateOfBirth || null,
    contactNumber: contactNumber || null,
    medicalHistory: medicalHistory || null,
    injuryDate: injuryDate || null,
    injuryMechanism: injuryMechanism || null,
    doctorId: userId,
  }).returning();
  return res.status(201).json({
    id: patient.uid,
    patientId: patient.patientId,
    fullName: patient.fullName,
    age: patient.age,
    gender: patient.gender,
    dateOfBirth: patient.dateOfBirth,
    contactNumber: patient.contactNumber,
    medicalHistory: patient.medicalHistory,
    injuryDate: patient.injuryDate,
    injuryMechanism: patient.injuryMechanism,
    createdAt: patient.createdAt?.toISOString(),
    scanCount: 0,
  });
});

router.get("/:id", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.uid, req.params.id)).limit(1);
  if (!patient || patient.doctorId !== userId) {
    return res.status(404).json({ error: "not_found", message: "Patient not found" });
  }
  const scans = await db.select().from(scansTable).where(eq(scansTable.patientId, patient.uid));
  return res.json({
    id: patient.uid,
    patientId: patient.patientId,
    fullName: patient.fullName,
    age: patient.age,
    gender: patient.gender,
    dateOfBirth: patient.dateOfBirth,
    contactNumber: patient.contactNumber,
    medicalHistory: patient.medicalHistory,
    injuryDate: patient.injuryDate,
    injuryMechanism: patient.injuryMechanism,
    createdAt: patient.createdAt?.toISOString(),
    scanCount: scans.length,
  });
});

router.get("/:id/scans", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.uid, req.params.id)).limit(1);
  if (!patient || patient.doctorId !== userId) {
    return res.status(404).json({ error: "not_found", message: "Patient not found" });
  }
  const scans = await db.select().from(scansTable).where(eq(scansTable.patientId, patient.uid)).orderBy(desc(scansTable.uploadedAt));
  return res.json(scans.map(s => ({
    id: s.uid,
    patientId: s.patientId,
    scanType: s.scanType,
    fileName: s.fileName,
    fileUrl: s.fileUrl,
    status: s.status,
    uploadedAt: s.uploadedAt?.toISOString(),
  })));
});

export default router;
