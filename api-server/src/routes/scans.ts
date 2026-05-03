import { Router, type IRouter } from "express";
import { db, scansTable, patientsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { tokens } from "./auth.js";
import { groq } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

function generateUid(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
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

router.post("/upload", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const { patientId, scanType, fileName, fileData, notes } = req.body;
  if (!patientId || !scanType || !fileName) {
    return res.status(400).json({ error: "validation", message: "patientId, scanType, and fileName are required" });
  }
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.uid, patientId)).limit(1);
  if (!patient || patient.doctorId !== userId) {
    return res.status(404).json({ error: "not_found", message: "Patient not found" });
  }
  const uid = generateUid();
  const [scan] = await db.insert(scansTable).values({
    uid,
    patientId,
    scanType,
    fileName,
    fileUrl: fileData ? `data:application/octet-stream;base64,${fileData.substr(0, 50)}...` : null,
    status: "pending",
    notes: notes || null,
  }).returning();
  return res.status(201).json({
    id: scan.uid,
    patientId: scan.patientId,
    scanType: scan.scanType,
    fileName: scan.fileName,
    fileUrl: scan.fileUrl,
    status: scan.status,
    uploadedAt: scan.uploadedAt?.toISOString(),
  });
});

router.get("/:id", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;
  const [scan] = await db.select().from(scansTable).where(eq(scansTable.uid, req.params.id)).limit(1);
  if (!scan) {
    return res.status(404).json({ error: "not_found", message: "Scan not found" });
  }
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.uid, scan.patientId)).limit(1);
  return res.json({
    id: scan.uid,
    patientId: scan.patientId,
    scanType: scan.scanType,
    fileName: scan.fileName,
    fileUrl: scan.fileUrl,
    status: scan.status,
    uploadedAt: scan.uploadedAt?.toISOString(),
    analysis: scan.analysisData || null,
    patient: patient ? {
      id: patient.uid,
      patientId: patient.patientId,
      fullName: patient.fullName,
      age: patient.age,
      gender: patient.gender,
    } : null,
  });
});

router.post("/:id/analyze", async (req, res) => {
  const userId = requireAuth(req, res);
  if (!userId) return;

  const [scan] = await db.select().from(scansTable).where(eq(scansTable.uid, req.params.id)).limit(1);
  if (!scan) {
    return res.status(404).json({ error: "not_found", message: "Scan not found" });
  }
  const [patient] = await db.select().from(patientsTable).where(eq(patientsTable.uid, scan.patientId)).limit(1);

  await db.update(scansTable).set({ status: "analyzing" }).where(eq(scansTable.uid, req.params.id));

  const prompt = `You are an expert maxillofacial surgeon and AI medical imaging specialist analyzing a panfacial fracture case.

Patient: ${patient?.fullName || "Unknown"}, Age: ${patient?.age || "Unknown"}, Gender: ${patient?.gender || "Unknown"}
Scan type: ${scan.scanType}, File: ${scan.fileName}
Injury mechanism: ${patient?.injuryMechanism || "Trauma"}
Medical history: ${patient?.medicalHistory || "None documented"}

Generate a comprehensive, realistic panfacial fracture analysis. Panfacial fractures involve multiple facial bones simultaneously. Return ONLY valid JSON with this exact structure:

{
  "totalFractureSites": <number 3-8>,
  "severity": "<mild|moderate|severe|critical>",
  "overallAssessment": "<2-3 sentences clinical assessment>",
  "estimatedSurgicalTime": "<e.g. 4-6 hours>",
  "fracturedBones": [
    {
      "id": "<unique_id>",
      "boneName": "<bone name e.g. Mandible, Maxilla, Zygoma, Orbital floor, Frontal bone, Nasal bones, Naso-orbito-ethmoid>",
      "location": "<specific anatomical location>",
      "severity": "<minor|moderate|severe>",
      "fractureLength": <number in mm, 10-80>,
      "fractureType": "<e.g. Comminuted, Linear, Displaced, Subcondylar, Le Fort I/II/III, Tripod>",
      "platesRequired": <number 1-4>,
      "screwsRequired": <number 4-12>,
      "colorCode": "<green|yellow|red based on severity minor=green moderate=yellow severe=red>",
      "notes": "<surgical note>"
    }
  ],
  "platingSequence": [
    {
      "step": <number>,
      "boneName": "<bone>",
      "plateType": "<e.g. Reconstruction plate 2.4mm, Miniplate 1.5mm, Microplate 1.0mm>",
      "rationale": "<why this bone is plated in this order>",
      "estimatedTime": "<e.g. 45-60 minutes>"
    }
  ],
  "treatmentSuggestions": [
    "<clinical suggestion 1>",
    "<clinical suggestion 2>",
    "<clinical suggestion 3>",
    "<clinical suggestion 4>"
  ],
  "preOperativeNotes": "<pre-operative preparation notes>",
  "postOperativeNotes": "<post-operative care instructions>"
}

Make this clinically realistic for a panfacial fracture case. Include 4-7 fractured bones typically seen in panfacial fractures (mandible, maxilla, zygoma, orbital bones, frontal bone, etc.). The plating sequence must follow correct surgical order (typically: mandible/posterior stability first, then midface, then upper face/orbital).`;

  try {
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_tokens: 4096,
      messages: [{ role: "user", content: prompt }],
      response_format: { type: "json_object" },
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) throw new Error("No response from AI");

    const analysisData = JSON.parse(content);
    const analysisId = generateUid();

    const fullAnalysis = {
      id: analysisId,
      scanId: scan.uid,
      ...analysisData,
      analyzedAt: new Date().toISOString(),
    };

    await db.update(scansTable).set({
      status: "completed",
      analysisData: fullAnalysis,
    }).where(eq(scansTable.uid, req.params.id));

    return res.json(fullAnalysis);
  } catch (error: any) {
    await db.update(scansTable).set({ status: "failed" }).where(eq(scansTable.uid, req.params.id));
    console.error("Analysis error:", error?.message || error);
    return res.status(500).json({ 
      error: "analysis_failed", 
      message: error?.message || "AI analysis failed",
      details: error?.errorDetails || error?.status || undefined
    });
  }
});

export default router;
