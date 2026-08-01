import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Please enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  fullName: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name is too long"),
  email: z.email("Please enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long"),
  phone: z.string().min(7, "Please enter a valid phone number").optional(),
  gender: z.enum(["Male", "Female", "Other"]).optional(),
  role: z.enum(["admin", "doctor", "patient"]),
});

export const doctorSchema = z.object({
  fullName: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name is too long"),
  email: z.email("Please enter a valid email address"),
  phone: z.string().min(7, "Please enter a valid phone number").optional().or(z.literal("")),
  gender: z.enum(["Male", "Female", "Other"]).optional().or(z.literal("")),
  specialization: z
    .string()
    .min(2, "Specialization is required"),
  qualification: z.string().optional().or(z.literal("")),
  experience_years: z.coerce
    .number()
    .min(0, "Must be 0 or more")
    .max(60, "Invalid years of experience")
    .optional(),
  consultation_fee: z.coerce
    .number()
    .min(0, "Fee must be 0 or more")
    .optional(),
  bio: z.string().max(1000, "Bio is too long").optional().or(z.literal("")),
  availability_status: z.enum(["Available", "Busy", "On Leave"]).optional(),
});

export const patientSchema = z.object({
  fullName: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name is too long"),
  email: z.email("Please enter a valid email address").optional().or(z.literal("")),
  phone: z.string().min(7, "Please enter a valid phone number").optional().or(z.literal("")),
  gender: z.enum(["Male", "Female", "Other"]).optional().or(z.literal("")),
  date_of_birth: z.string().optional().or(z.literal("")),
  blood_group: z
    .enum(["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"])
    .optional(),
  emergency_contact: z.string().optional().or(z.literal("")),
  address: z.string().max(500, "Address is too long").optional().or(z.literal("")),
});

export const profileSchema = z.object({
  fullName: z
    .string()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name is too long"),
  phone: z.string().min(7, "Please enter a valid phone number").optional().or(z.literal("")),
  gender: z.enum(["Male", "Female", "Other"]).optional().or(z.literal("")),
});

export const appointmentSchema = z.object({
  doctor_id: z.uuid("Please select a doctor"),
  appointment_date: z.string().min(1, "Please choose a date"),
  appointment_time: z.string().min(1, "Please choose a time"),
  reason: z.string().max(1000, "Reason is too long").optional().or(z.literal("")),
});

export const medicalRecordSchema = z.object({
  appointment_id: z.uuid("Please select an appointment"),
  diagnosis: z.string().min(2, "Diagnosis is required"),
  symptoms: z.string().max(1000, "Too long").optional().or(z.literal("")),
  treatment: z.string().max(2000, "Too long").optional().or(z.literal("")),
  notes: z.string().max(2000, "Too long").optional().or(z.literal("")),
});

export const prescriptionSchema = z.object({
  medicine_name: z.string().min(2, "Medicine name is required"),
  dosage: z.string().max(100, "Too long").optional().or(z.literal("")),
  frequency: z.string().max(200, "Too long").optional().or(z.literal("")),
  duration: z.string().max(100, "Too long").optional().or(z.literal("")),
  instructions: z.string().max(500, "Too long").optional().or(z.literal("")),
});

export const hospitalSettingsSchema = z.object({
  hospital_name: z.string().min(2, "Hospital name is required"),
  address: z.string().max(500, "Too long").optional().or(z.literal("")),
  phone: z.string().max(50, "Too long").optional().or(z.literal("")),
  email: z.email("Please enter a valid email").optional().or(z.literal("")),
  opening_time: z.string().optional().or(z.literal("")),
  closing_time: z.string().optional().or(z.literal("")),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type DoctorValues = z.input<typeof doctorSchema>;
export type PatientValues = z.infer<typeof patientSchema>;
export type ProfileValues = z.infer<typeof profileSchema>;
export type AppointmentValues = z.infer<typeof appointmentSchema>;
export type MedicalRecordValues = z.infer<typeof medicalRecordSchema>;
export type PrescriptionValues = z.infer<typeof prescriptionSchema>;
export type HospitalSettingsValues = z.infer<typeof hospitalSettingsSchema>;

export function flattenZodError(error: z.ZodError): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "form";
    if (!result[key]) result[key] = [];
    result[key].push(issue.message);
  }
  return result;
}
