export type Role = "admin" | "doctor" | "patient";
export type Gender = "Male" | "Female" | "Other";
export type AppointmentStatus =
  | "Pending"
  | "Accepted"
  | "Rejected"
  | "Completed"
  | "Cancelled";
export type AvailabilityStatus = "Available" | "Busy" | "On Leave";
export type BloodGroup =
  | "A+"
  | "A-"
  | "B+"
  | "B-"
  | "AB+"
  | "AB-"
  | "O+"
  | "O-"
  | "Unknown";

export interface Profile {
  id: string;
  auth_user_id: string;
  full_name: string;
  email: string;
  phone: string | null;
  gender: Gender | null;
  role: Role;
  avatar_url: string | null;
  created_at: string;
}

export interface DoctorProfile {
  id: string;
  profile_id: string;
  specialization: string;
  qualification: string | null;
  experience_years: number | null;
  consultation_fee: number | null;
  bio: string | null;
  availability_status: AvailabilityStatus;
  created_at: string;
}

export interface Patient {
  id: string;
  profile_id: string;
  date_of_birth: string | null;
  blood_group: BloodGroup | null;
  emergency_contact: string | null;
  address: string | null;
  created_at: string;
}

export interface Appointment {
  id: string;
  patient_id: string;
  doctor_id: string;
  appointment_date: string;
  appointment_time: string;
  reason: string | null;
  status: AppointmentStatus;
  created_at: string;
}

export interface MedicalRecord {
  id: string;
  appointment_id: string;
  patient_id: string;
  doctor_id: string;
  diagnosis: string;
  symptoms: string | null;
  treatment: string | null;
  notes: string | null;
  created_at: string;
}

export interface Prescription {
  id: string;
  medical_record_id: string;
  medicine_name: string;
  dosage: string | null;
  frequency: string | null;
  duration: string | null;
  instructions: string | null;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface HospitalSetting {
  id: string;
  hospital_name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  opening_time: string | null;
  closing_time: string | null;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  module: string;
  created_at: string;
}

/* -------- Joined / extended shapes -------- */

export interface DoctorWithProfile extends DoctorProfile {
  profile: Profile;
  patient_count?: number;
  appointment_count?: number;
}

export interface PatientWithProfile extends Patient {
  profile: Profile;
  appointment_count?: number;
}

export interface AppointmentWithRelations extends Appointment {
  patient: PatientWithProfile | null;
  doctor: DoctorWithProfile | null;
  medical_records?: MedicalRecord[];
}

export interface MedicalRecordWithRelations extends MedicalRecord {
  appointment: Appointment | null;
  patient: PatientWithProfile | null;
  doctor: DoctorWithProfile | null;
  prescriptions: Prescription[];
}

export interface NotificationWithProfile extends Notification {
  profile?: Profile;
}

export type ActionResult<T = undefined> =
  | { success: true; data?: T; message?: string; fieldErrors?: Record<string, string[]> }
  | { success: false; error: string; fieldErrors?: Record<string, string[]> };
