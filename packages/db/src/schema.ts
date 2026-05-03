import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const usersTable = sqliteTable("users", {
  uid: text("uid").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  fullName: text("full_name").notNull(),
  specialization: text("specialization"),
  hospital: text("hospital"),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const patientsTable = sqliteTable("patients", {
  uid: text("uid").primaryKey(),
  patientId: text("patient_id").notNull().unique(),
  fullName: text("full_name").notNull(),
  age: integer("age"),
  gender: text("gender"),
  dateOfBirth: text("date_of_birth"),
  contactNumber: text("contact_number"),
  medicalHistory: text("medical_history"),
  injuryDate: text("injury_date"),
  injuryMechanism: text("injury_mechanism"),
  doctorId: text("doctor_id").notNull().references(() => usersTable.uid),
  createdAt: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});

export const scansTable = sqliteTable("scans", {
  uid: text("uid").primaryKey(),
  patientId: text("patient_id").notNull().references(() => patientsTable.uid),
  scanType: text("scan_type").notNull(),
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url"),
  status: text("status").notNull().default("pending"),
  analysisData: text("analysis_data", { mode: "json" }),
  notes: text("notes"),
  uploadedAt: integer("uploaded_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
});
