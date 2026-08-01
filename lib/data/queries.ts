import "server-only";

import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { getDoctorProfile, getPatientProfile, getProfile } from "@/lib/auth";
import type {
  AppointmentStatus,
  AppointmentWithRelations,
  AuditLog,
  DoctorWithProfile,
  HospitalSetting,
  MedicalRecordWithRelations,
  Notification,
  PatientWithProfile,
  Prescription,
} from "@/types";

const doctorSelect = `
  id, profile_id, specialization, qualification, experience_years,
  consultation_fee, bio, availability_status, created_at,
  profile:profiles(id, full_name, email, phone, gender, role, avatar_url)
`;

const patientSelect = `
  id, profile_id, date_of_birth, blood_group, emergency_contact, address, created_at,
  profile:profiles(id, full_name, email, phone, gender, role, avatar_url)
`;

const appointmentSelect = `
  id, patient_id, doctor_id, appointment_date, appointment_time, reason, status, created_at,
  patient:patients(${patientSelect}),
  doctor:doctor_profiles(${doctorSelect})
`;

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

export function addDays(date: Date, days: number) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function formatDateKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

/* =====================================================================
   Shared / admin queries
   ===================================================================== */

export const getHospitalSettings = cache(async (): Promise<HospitalSetting | null> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("hospital_settings")
    .select("*")
    .limit(1)
    .maybeSingle();
  return data ?? null;
});

export const getAdminStats = cache(async () => {
  const supabase = await createClient();
  const today = todayStr();

  const [doctors, patients, todayApps, completed, pending, revenue] =
    await Promise.all([
      supabase.from("doctor_profiles").select("id", { count: "exact", head: true }),
      supabase.from("patients").select("id", { count: "exact", head: true }),
      supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .eq("appointment_date", today),
      supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .eq("status", "Completed"),
      supabase
        .from("appointments")
        .select("id", { count: "exact", head: true })
        .eq("status", "Pending"),
      supabase
        .from("appointments")
        .select("doctor:doctor_profiles(consultation_fee)")
        .eq("status", "Completed"),
    ]);

  const revData = revenue.data ?? [];
  const totalRevenue = revData.reduce(
    (sum, row) =>
      sum +
      Number(
        (row as { doctor?: { consultation_fee?: number | null } }).doctor
          ?.consultation_fee ?? 0
      ),
    0
  );

  return {
    totalDoctors: doctors.count ?? 0,
    totalPatients: patients.count ?? 0,
    todaysAppointments: todayApps.count ?? 0,
    completedAppointments: completed.count ?? 0,
    pendingAppointments: pending.count ?? 0,
    totalRevenue,
  };
});

export const getDoctors = cache(
  async (search?: string): Promise<DoctorWithProfile[]> => {
    const supabase = await createClient();
    let query = supabase.from("doctor_profiles").select(doctorSelect).order("created_at", { ascending: false });
    if (search) {
      query = query.ilike("profile.full_name", `%${search}%`);
    }
    const { data, error } = await query;
    if (error) return [];
    return (data ?? []) as unknown as DoctorWithProfile[];
  }
);

export const getDoctorById = cache(
  async (id: string): Promise<DoctorWithProfile | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("doctor_profiles")
      .select(doctorSelect)
      .eq("id", id)
      .maybeSingle();
    if (error) return null;
    const doctor = data as unknown as DoctorWithProfile | null;
    if (!doctor || !doctor.profile) return null;
    return doctor;
  }
);

export const getPatients = cache(
  async (search?: string): Promise<PatientWithProfile[]> => {
    const supabase = await createClient();
    let query = supabase.from("patients").select(patientSelect).order("created_at", { ascending: false });
    if (search) {
      query = query.ilike("profile.full_name", `%${search}%`);
    }
    const { data, error } = await query;
    if (error) return [];
    return (data ?? []) as unknown as PatientWithProfile[];
  }
);

export const getPatientById = cache(
  async (id: string): Promise<PatientWithProfile | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("patients")
      .select(patientSelect)
      .eq("id", id)
      .maybeSingle();
    if (error) return null;
    return (data as unknown as PatientWithProfile) ?? null;
  }
);

export interface AppointmentFilters {
  status?: AppointmentStatus | "All";
  doctorId?: string;
  patientId?: string;
  date?: string;
  search?: string;
  limit?: number;
}

export const getAppointments = cache(
  async (filters: AppointmentFilters = {}): Promise<AppointmentWithRelations[]> => {
    const supabase = await createClient();
    let query = supabase
      .from("appointments")
      .select(appointmentSelect)
      .order("appointment_date", { ascending: true })
      .order("appointment_time", { ascending: true });

    if (filters.status && filters.status !== "All") query = query.eq("status", filters.status);
    if (filters.doctorId) query = query.eq("doctor_id", filters.doctorId);
    if (filters.patientId) query = query.eq("patient_id", filters.patientId);
    if (filters.date) query = query.eq("appointment_date", filters.date);
    if (filters.search) {
      query = query.or(
        `reason.ilike.%${filters.search}%,patient.profile.full_name.ilike.%${filters.search}%,doctor.profile.full_name.ilike.%${filters.search}%`
      );
    }
    if (filters.limit) query = query.limit(filters.limit);

    const { data, error } = await query;
    if (error) return [];
    return (data ?? []) as unknown as AppointmentWithRelations[];
  }
);

export const getAppointmentById = cache(
  async (id: string): Promise<AppointmentWithRelations | null> => {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("appointments")
      .select(`${appointmentSelect}, medical_records(*)`)
      .eq("id", id)
      .maybeSingle();
    if (error) return null;
    return (data as unknown as AppointmentWithRelations) ?? null;
  }
);

export const getNotifications = cache(
  async (limit = 8): Promise<Notification[]> => {
    const profile = await getProfile();
    if (!profile) return [];
    const supabase = await createClient();
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(limit);
    return (data ?? []) as Notification[];
  }
);

export const getUnreadNotificationsCount = cache(async () => {
  const profile = await getProfile();
  if (!profile) return 0;
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", profile.id)
    .eq("is_read", false);
  return count ?? 0;
});

export const getRecentAuditLogs = cache(async (limit = 12): Promise<AuditLog[]> => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("audit_logs")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as AuditLog[];
});

/** Appointments grouped by day for the last `days` days (admin analytics). */
export const getAppointmentsTrend = cache(async (days = 14) => {
  const supabase = await createClient();
  const start = formatDateKey(addDays(new Date(), -(days - 1)));
  const { data } = await supabase
    .from("appointments")
    .select("appointment_date, status")
    .gte("appointment_date", start)
    .order("appointment_date", { ascending: true });

  const map = new Map<string, { date: string; total: number; completed: number; pending: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const key = formatDateKey(addDays(new Date(), -i));
    map.set(key, { date: key, total: 0, completed: 0, pending: 0 });
  }
  for (const row of data ?? []) {
    const entry = map.get(row.appointment_date as string);
    if (!entry) continue;
    entry.total += 1;
    if (row.status === "Completed") entry.completed += 1;
    if (row.status === "Pending") entry.pending += 1;
  }
  return Array.from(map.values());
});

export const getDoctorsBySpecialization = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.from("doctor_profiles").select("specialization");
  const map = new Map<string, number>();
  for (const row of data ?? []) {
    const key = row.specialization || "General";
    map.set(key, (map.get(key) ?? 0) + 1);
  }
  return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
});

/** Completed appointment counts per doctor (performance). */
export const getDoctorPerformance = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("appointments")
    .select("status, doctor:doctor_profiles(id, profile:profiles(full_name))")
    .in("status", ["Accepted", "Completed"]);

  const map = new Map<string, { name: string; completed: number; accepted: number }>();
  for (const row of data ?? []) {
    const doctor = row.doctor as unknown as {
      profile?: { full_name?: string };
    };
    const name = doctor?.profile?.full_name ?? "Unknown";
    const entry = map.get(name) ?? { name, completed: 0, accepted: 0 };
    if (row.status === "Completed") entry.completed += 1;
    else entry.accepted += 1;
    map.set(name, entry);
  }
  return Array.from(map.values()).sort((a, b) => b.completed - a.completed);
});

export const getMonthlySignups = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("created_at, role");

  const byMonth = new Map<string, { month: string; doctors: number; patients: number }>();
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    byMonth.set(key, {
      month: d.toLocaleString("en-US", { month: "short" }),
      doctors: 0,
      patients: 0,
    });
  }
  for (const row of data ?? []) {
    const date = new Date(row.created_at as string);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const entry = byMonth.get(key);
    if (!entry) continue;
    if (row.role === "doctor") entry.doctors += 1;
    else if (row.role === "patient") entry.patients += 1;
  }
  return Array.from(byMonth.values());
});

/* =====================================================================
   Doctor queries
   ===================================================================== */

export const getDoctorDashboardStats = cache(async () => {
  const doctor = await getDoctorProfile();
  const today = todayStr();
  const empty = {
    todaysAppointments: 0,
    upcomingAppointments: 0,
    completedConsultations: 0,
    pendingRequests: 0,
    totalPatients: 0,
  };
  if (!doctor) return empty;

  const supabase = await createClient();
  const [todayAppts, upcoming, completed, pending, patients] = await Promise.all([
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("doctor_id", doctor.id)
      .eq("appointment_date", today)
      .in("status", ["Pending", "Accepted"]),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("doctor_id", doctor.id)
      .gte("appointment_date", today)
      .eq("status", "Accepted"),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("doctor_id", doctor.id)
      .eq("status", "Completed"),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("doctor_id", doctor.id)
      .eq("status", "Pending"),
    supabase
      .from("appointments")
      .select("patient_id")
      .eq("doctor_id", doctor.id)
      .in("status", ["Accepted", "Completed", "Pending"]),
  ]);

  return {
    todaysAppointments: todayAppts.count ?? 0,
    upcomingAppointments: upcoming.count ?? 0,
    completedConsultations: completed.count ?? 0,
    pendingRequests: pending.count ?? 0,
    totalPatients: new Set((patients.data ?? []).map((p) => p.patient_id)).size,
  };
});

export const getDoctorAppointments = cache(
  async (filters: AppointmentFilters = {}): Promise<AppointmentWithRelations[]> => {
    const doctor = await getDoctorProfile();
    if (!doctor) return [];
    const supabase = await createClient();
    let query = supabase
      .from("appointments")
      .select(appointmentSelect)
      .eq("doctor_id", doctor.id)
      .order("appointment_date", { ascending: true })
      .order("appointment_time", { ascending: true });

    if (filters.status && filters.status !== "All") query = query.eq("status", filters.status);
    if (filters.date) query = query.eq("appointment_date", filters.date);
    if (filters.patientId) query = query.eq("patient_id", filters.patientId);
    if (filters.search) {
      query = query.or(`reason.ilike.%${filters.search}%,patient.profile.full_name.ilike.%${filters.search}%`);
    }
    if (filters.limit) query = query.limit(filters.limit);

    const { data, error } = await query;
    if (error) return [];
    return (data ?? []) as unknown as AppointmentWithRelations[];
  }
);

export const getDoctorPatients = cache(
  async (search?: string): Promise<PatientWithProfile[]> => {
    const doctor = await getDoctorProfile();
    if (!doctor) return [];
    const supabase = await createClient();
    const { data } = await supabase
      .from("appointments")
      .select(`patient:patients(${patientSelect})`)
      .eq("doctor_id", doctor.id)
      .in("status", ["Pending", "Accepted", "Completed"]);

    const map = new Map<string, PatientWithProfile>();
    for (const row of data ?? []) {
      const patient = row.patient as unknown as PatientWithProfile;
      if (patient) map.set(patient.id, patient);
    }
    const patients = Array.from(map.values());
    if (search) {
      return patients.filter((p) =>
        p.profile.full_name.toLowerCase().includes(search.toLowerCase())
      );
    }
    return patients;
  }
);

export const getDoctorRecords = cache(
  async (): Promise<MedicalRecordWithRelations[]> => {
    const doctor = await getDoctorProfile();
    if (!doctor) return [];
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("medical_records")
      .select(
        `*, appointment:appointments(id, appointment_date, appointment_time, reason, status),
         patient:patients(${patientSelect}),
         prescriptions(*)`
      )
      .eq("doctor_id", doctor.id)
      .order("created_at", { ascending: false });
    if (error) return [];
    return (data ?? []) as unknown as MedicalRecordWithRelations[];
  }
);

export const getPatientHistory = cache(
  async (patientId: string) => {
    const supabase = await createClient();
    const [records, patient] = await Promise.all([
      supabase
        .from("medical_records")
        .select(
          `*, appointment:appointments(id, appointment_date, appointment_time, reason, status),
           doctor:doctor_profiles(${doctorSelect}),
           prescriptions(*)`
        )
        .eq("patient_id", patientId)
        .order("created_at", { ascending: false }),
      supabase.from("patients").select(patientSelect).eq("id", patientId).maybeSingle(),
    ]);
    return {
      records: (records.data ?? []) as unknown as MedicalRecordWithRelations[],
      patient: (patient.data as unknown as PatientWithProfile) ?? null,
    };
  }
);

export const getAppointmentByIdForDoctor = cache(
  async (id: string): Promise<AppointmentWithRelations | null> => {
    const doctor = await getDoctorProfile();
    if (!doctor) return null;
    const supabase = await createClient();
    const { data } = await supabase
      .from("appointments")
      .select(`${appointmentSelect}, medical_records(id, created_at, diagnosis)`)
      .eq("id", id)
      .eq("doctor_id", doctor.id)
      .maybeSingle();
    return (data as unknown as AppointmentWithRelations) ?? null;
  }
);

/* =====================================================================
   Patient queries
   ===================================================================== */

export const getPatientDashboardStats = cache(async () => {
  const patient = await getPatientProfile();
  const today = todayStr();
  const empty = {
    upcomingAppointments: 0,
    previousAppointments: 0,
    activePrescriptions: 0,
    completedConsultations: 0,
    medicalRecords: 0,
  };
  if (!patient) return empty;

  const supabase = await createClient();
  const [upcoming, previous, records] = await Promise.all([
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("patient_id", patient.id)
      .gte("appointment_date", today)
      .in("status", ["Pending", "Accepted"]),
    supabase
      .from("appointments")
      .select("id", { count: "exact", head: true })
      .eq("patient_id", patient.id)
      .lt("appointment_date", today),
    supabase
      .from("medical_records")
      .select("id")
      .eq("patient_id", patient.id),
  ]);

  const recordIds = (records.data ?? []).map((r) => r.id as string);
  let prescriptionCount = 0;
  if (recordIds.length > 0) {
    const pres = await supabase
      .from("prescriptions")
      .select("id", { count: "exact", head: true })
      .in("medical_record_id", recordIds);
    prescriptionCount = pres.count ?? 0;
  }

  return {
    upcomingAppointments: upcoming.count ?? 0,
    previousAppointments: previous.count ?? 0,
    activePrescriptions: prescriptionCount,
    completedConsultations: 0,
    medicalRecords: records.count ?? 0,
  };
});

export const getPatientAppointments = cache(
  async (filters: AppointmentFilters = {}): Promise<AppointmentWithRelations[]> => {
    const patient = await getPatientProfile();
    if (!patient) return [];
    const supabase = await createClient();
    let query = supabase
      .from("appointments")
      .select(appointmentSelect)
      .eq("patient_id", patient.id)
      .order("appointment_date", { ascending: true })
      .order("appointment_time", { ascending: true });

    if (filters.status && filters.status !== "All") query = query.eq("status", filters.status);
    if (filters.date) query = query.eq("appointment_date", filters.date);
    if (filters.limit) query = query.limit(filters.limit);

    const { data, error } = await query;
    if (error) return [];
    return (data ?? []) as unknown as AppointmentWithRelations[];
  }
);

export const getPatientRecords = cache(
  async (): Promise<MedicalRecordWithRelations[]> => {
    const patient = await getPatientProfile();
    if (!patient) return [];
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("medical_records")
      .select(
        `*, appointment:appointments(id, appointment_date, appointment_time, reason, status),
         doctor:doctor_profiles(${doctorSelect}),
         prescriptions(*)`
      )
      .eq("patient_id", patient.id)
      .order("created_at", { ascending: false });
    if (error) return [];
    return (data ?? []) as unknown as MedicalRecordWithRelations[];
  }
);

export const getPatientPrescriptions = cache(
  async (): Promise<(Prescription & { record: MedicalRecordWithRelations })[]> => {
    const patient = await getPatientProfile();
    if (!patient) return [];
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("prescriptions")
      .select(
        `*,
         record:medical_records(
           *, appointment:appointments(id, appointment_date, appointment_time, reason),
           doctor:doctor_profiles(${doctorSelect})
         )`
      )
      .order("created_at", { ascending: false });
    if (error) return [];
    return (data ?? []) as unknown as (Prescription & { record: MedicalRecordWithRelations })[];
  }
);

export const getAvailableDoctors = cache(
  async (params: { search?: string; specialization?: string }) => {
    const supabase = await createClient();
    let query = supabase
      .from("doctor_profiles")
      .select(doctorSelect)
      .order("availability_status", { ascending: true });

    if (params.specialization && params.specialization !== "All") {
      query = query.eq("specialization", params.specialization);
    }
    if (params.search) {
      query = query.or(
        `specialization.ilike.%${params.search}%,profile.full_name.ilike.%${params.search}%`
      );
    }
    const { data } = await query;
    const doctors = ((data ?? []) as unknown as DoctorWithProfile[]).filter(
      (d) => d.profile
    );
    doctors.sort((a, b) => {
      const byStatus = a.availability_status.localeCompare(b.availability_status);
      if (byStatus !== 0) return byStatus;
      return a.profile.full_name.localeCompare(b.profile.full_name);
    });
    return doctors;
  }
);

export const getAvailableTimeSlots = cache(
  async (doctorId: string, date: string): Promise<string[]> => {
    const supabase = await createClient();
    const { data } = await supabase.rpc("get_booked_slots", {
      p_doctor_id: doctorId,
      p_date: date,
    });
    return ((data ?? []) as { slot: string }[]).map((row) => row.slot);
  }
);
