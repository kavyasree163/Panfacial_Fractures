import { z } from "zod";

export const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  fullName: z.string().min(1),
  specialization: z.string().optional(),
  hospital: z.string().optional(),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const CreatePatientSchema = z.object({
  fullName: z.string().min(1),
  age: z.number().int().positive().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  contactNumber: z.string().optional(),
  medicalHistory: z.string().optional(),
  injuryDate: z.string().optional(),
  injuryMechanism: z.string().optional(),
});

export const UploadScanSchema = z.object({
  patientId: z.string(),
  scanType: z.string(),
  fileName: z.string(),
  fileData: z.string().optional(),
  notes: z.string().optional(),
});
