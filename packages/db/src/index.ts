import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as schema from "./schema.js";
import { resolve } from "path";
import { mkdirSync } from "fs";

const dbDir = process.env.DB_DIR || "./data";
mkdirSync(dbDir, { recursive: true });

const dbPath = resolve(dbDir, "fracture-planner.db");

const client = createClient({
  url: `file:${dbPath}`,
});

export const db = drizzle(client, { schema });

// Create tables if they don't exist
await client.executeMultiple(`
  CREATE TABLE IF NOT EXISTS users (
    uid TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    specialization TEXT,
    hospital TEXT,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS patients (
    uid TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    age INTEGER,
    gender TEXT,
    date_of_birth TEXT,
    contact_number TEXT,
    medical_history TEXT,
    injury_date TEXT,
    injury_mechanism TEXT,
    doctor_id TEXT NOT NULL REFERENCES users(uid),
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS scans (
    uid TEXT PRIMARY KEY,
    patient_id TEXT NOT NULL REFERENCES patients(uid),
    scan_type TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_url TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    analysis_data TEXT,
    notes TEXT,
    uploaded_at INTEGER DEFAULT (unixepoch())
  );
`);

export { usersTable, patientsTable, scansTable } from "./schema.js";
