/**
 * MediCare Pro — test data seeder
 *
 * Uses the service-role key so it bypasses RLS (no auth session needed).
 * Safe to re-run: it upserts core rows and skips slots already booked.
 *
 * Usage:  node scripts/seed.mjs
 */
import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

const env = fs.readFileSync(path.resolve(".env.local"), "utf8");
const get = (k) =>
  env
    .split(/\r?\n/)
    .find((l) => l.startsWith(k + "="))
    ?.split("=")
    .slice(1)
    .join("=")
    .trim() ?? "";

const url = get("NEXT_PUBLIC_SUPABASE_URL");
const key = get("SUPABASE_SERVICE_ROLE_KEY");
const supabase = createClient(url, key, { auth: { persistSession: false } });

const log = (label, ok) => console.log(`${ok ? "OK  " : "FAIL"} ${label}`);

async function main() {
  const { data: users, error: ue } = await supabase.auth.admin.listUsers();
  if (ue) throw new Error("listUsers: " + ue.message);

  const { data: profiles } = await supabase.from("profiles").select("*");
  const profileByAuth = new Map(profiles.map((p) => [p.auth_user_id, p]));

  // 1. Ensure every auth user has a profile (create missing ones).
  const patientsFor = new Map(); // auth_user_id -> patient row
  const doctorsFor = new Map(); // auth_user_id -> doctor row

  for (const u of users.users) {
    let profile = profileByAuth.get(u.id);
    if (!profile) {
      const meta = u.user_metadata ?? {};
      const role = meta.role === "doctor" ? "doctor" : "patient";
      const { data: created, error } = await supabase
        .from("profiles")
        .insert({
          auth_user_id: u.id,
          full_name: meta.full_name || u.email.split("@")[0],
          email: u.email,
          phone: meta.phone || null,
          gender: meta.gender || null,
          role,
        })
        .select()
        .single();
      if (error) { log(`profile for ${u.email}: ${error.message}`, false); continue; }
      profile = created;
      log(`created profile for ${u.email} (${role})`, true);
    }

    // 2. Ensure the role-specific row exists.
    if (profile.role === "doctor") {
      const { data: dp } = await supabase
        .from("doctor_profiles")
        .select("*")
        .eq("profile_id", profile.id)
        .maybeSingle();
      if (!dp) {
        const { data: created, error } = await supabase
          .from("doctor_profiles")
          .insert({ profile_id: profile.id })
          .select()
          .single();
        if (error) { log(`doctor_profiles for ${u.email}: ${error.message}`, false); continue; }
        doctorsFor.set(u.id, created);
        log(`created doctor_profiles for ${u.email}`, true);
      } else {
        doctorsFor.set(u.id, dp);
      }
    } else if (profile.role === "patient") {
      const { data: pt } = await supabase
        .from("patients")
        .select("*")
        .eq("profile_id", profile.id)
        .maybeSingle();
      if (!pt) {
        const { data: created, error } = await supabase
          .from("patients")
          .insert({ profile_id: profile.id })
          .select()
          .single();
        if (error) { log(`patients for ${u.email}: ${error.message}`, false); continue; }
        patientsFor.set(u.id, created);
        log(`created patients row for ${u.email}`, true);
      } else {
        patientsFor.set(u.id, pt);
      }
    }
  }

  const doctorRows = Array.from(doctorsFor.values());
  const patientRows = Array.from(patientsFor.values());
  if (doctorRows.length === 0 || patientRows.length === 0) {
    throw new Error("Need at least one doctor and one patient account to seed appointments.");
  }
  console.log(`\nReady: ${doctorRows.length} doctor(s), ${patientRows.length} patient(s)\n`);

  // 3. Appointments with distinct (doctor, date, time) to respect unique partial index.
  const specializations = ["Cardiology", "Neurology", "Orthopedics", "Pediatrics", "Dermatology"];
  const reasons = [
    "Persistent chest pain and shortness of breath",
    "Chronic migraine episodes for the past two weeks",
    "Follow-up review of recent blood test results",
    "Severe joint pain in the right knee",
    "Routine annual physical examination",
    "Skin rash and itching on both forearms",
    "Dizziness and occasional blurred vision",
    "Recurring abdominal discomfort after meals",
  ];
  const statuses = ["Pending", "Accepted", "Completed", "Completed", "Rejected", "Cancelled"];
  const now = new Date();

  let seededAppointments = 0;
  const timePool = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "14:00", "14:30", "15:00", "15:30", "16:00"];
  const doctorTime = new Map(); // `${doctorId}|${date}` -> Set(times)

  for (let i = 0; i < 14; i++) {
    const doctor = doctorRows[i % doctorRows.length];
    const patient = patientRows[i % patientRows.length];
    const offset = i % 5; // -2..+2 days relative to today
    const date = new Date(now);
    date.setDate(date.getDate() + offset);
    const dateStr = date.toISOString().slice(0, 10);
    const key = `${doctor.id}|${dateStr}`;
    const used = doctorTime.get(key) ?? new Set();
    const free = timePool.find((t) => !used.has(t));
    if (!free) continue;
    used.add(free);
    doctorTime.set(key, used);

    const status = statuses[i % statuses.length];
    const { error } = await supabase.from("appointments").insert({
      patient_id: patient.id,
      doctor_id: doctor.id,
      appointment_date: dateStr,
      appointment_time: free,
      reason: reasons[i % reasons.length],
      status,
    });
    if (error) { log(`appointment #${i}: ${error.message}`, false); continue; }
    seededAppointments++;
  }
  log(`appointments seeded (${seededAppointments})`, true);

  // 4. Medical records + prescriptions for completed appointments.
  const { data: completedApps } = await supabase
    .from("appointments")
    .select("id, patient_id, doctor_id")
    .eq("status", "Completed")
    .limit(6);

  const diagnoses = [
    { d: "Hypertension, Stage 1", s: "Elevated blood pressure readings", t: "Prescribed ACE inhibitor; monitor BP daily" },
    { d: "Migraine without aura", s: "Recurring headaches, light sensitivity", t: "Triptans at onset; magnesium supplement" },
    { d: "Osteoarthritis, right knee", s: "Joint pain, stiffness in the morning", t: "NSAIDs; physiotherapy twice a week" },
    { d: "Allergic contact dermatitis", s: "Itchy red rash on forearms", t: "Topical corticosteroid; avoid allergen" },
    { d: "Iron deficiency anemia", s: "Fatigue, pallor, shortness of breath", t: "Oral iron supplementation; diet review" },
    { d: "Gastritis", s: "Abdominal discomfort after meals", t: "PPI before breakfast; avoid spicy food" },
  ];
  const meds = [
    { n: "Amlodipine", d: "5 mg", f: "Once daily", dur: "30 days" },
    { n: "Sumatriptan", d: "50 mg", f: "As needed", dur: "10 doses" },
    { n: "Ibuprofen", d: "400 mg", f: "Twice daily after food", dur: "14 days" },
    { n: "Hydrocortisone cream", d: "1%", f: "Apply twice daily", dur: "7 days" },
    { n: "Ferrous Sulfate", d: "325 mg", f: "Once daily", dur: "90 days" },
    { n: "Omeprazole", d: "20 mg", f: "Once daily before breakfast", dur: "28 days" },
  ];

  for (let i = 0; i < (completedApps ?? []).length; i++) {
    const app = completedApps[i];
    const rx = diagnoses[i % diagnoses.length];
    const { data: record, error: re } = await supabase
      .from("medical_records")
      .insert({
        appointment_id: app.id,
        patient_id: app.patient_id,
        doctor_id: app.doctor_id,
        diagnosis: rx.d,
        symptoms: rx.s,
        treatment: rx.t,
        notes: "Patient advised to schedule a follow-up in 4 weeks.",
      })
      .select()
      .single();
    if (re) { log(`medical_record #${i}: ${re.message}`, false); continue; }

    const m = meds[i % meds.length];
    const { error: pe } = await supabase.from("prescriptions").insert({
      medical_record_id: record.id,
      medicine_name: m.n,
      dosage: m.d,
      frequency: m.f,
      duration: m.dur,
      instructions: "Take exactly as directed. Report any side effects.",
    });
    if (pe) { log(`prescription #${i}: ${pe.message}`, false); continue; }
  }
  log("medical_records + prescriptions seeded", true);

  // 5. Notifications for the first profile + doctor profile.
  const profileRows = profiles ?? [];
  const target = profileRows.find((p) => p.role === "doctor") ?? profileRows[0];
  if (target) {
    const { error: ne } = await supabase.from("notifications").insert([
      {
        user_id: target.id,
        title: "Welcome to MediCare Pro",
        message: "Your account is ready. Complete your profile to get started.",
        is_read: false,
      },
      {
        user_id: target.id,
        title: "New appointment request",
        message: "A patient booked an appointment. Review it from your dashboard.",
        is_read: true,
      },
    ]);
    if (ne) log(`notifications: ${ne.message}`, false);
    else log("notifications seeded", true);
  }

  // 6. Audit log entries.
  const { error: ae } = await supabase.from("audit_logs").insert([
    { user_id: target?.id ?? null, action: "User registered", module: "Auth" },
    { user_id: target?.id ?? null, action: "Appointment status updated", module: "Appointments" },
    { user_id: target?.id ?? null, action: "Medical record created", module: "Records" },
  ]);
  if (ae) log(`audit_logs: ${ae.message}`, false);
  else log("audit_logs seeded", true);

  console.log("\nDone.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
