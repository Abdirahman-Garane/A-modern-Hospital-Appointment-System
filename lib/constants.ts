import type {
  AppointmentStatus,
  BloodGroup,
  Gender,
  Role,
} from "@/types";

export const APP_NAME = "MediCare Pro";

export const ROLES: { value: Role; label: string }[] = [
  { value: "admin", label: "Admin" },
  { value: "doctor", label: "Doctor" },
  { value: "patient", label: "Patient" },
];

export const GENDERS: Gender[] = ["Male", "Female", "Other"];

export const BLOOD_GROUPS: BloodGroup[] = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
  "Unknown",
];

export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  "Pending",
  "Accepted",
  "Rejected",
  "Completed",
  "Cancelled",
];

export const SPECIALIZATIONS = [
  "General Medicine",
  "Cardiology",
  "Dermatology",
  "Neurology",
  "Orthopedics",
  "Pediatrics",
  "Gynecology",
  "Ophthalmology",
  "ENT",
  "Psychiatry",
  "Dentistry",
  "Urology",
  "Gastroenterology",
  "Pulmonology",
  "Endocrinology",
  "Oncology",
  "Nephrology",
  "Rheumatology",
] as const;

export const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
] as const;

export const AVAILABILITY_STATUSES = [
  "Available",
  "Busy",
  "On Leave",
] as const;

/** Maps an appointment status to a Tailwind badge variant + label color. */
export const STATUS_STYLES: Record<
  AppointmentStatus,
  { badge: string; dot: string }
> = {
  Pending: {
    badge: "bg-warning/12 text-warning dark:bg-warning/15",
    dot: "bg-warning",
  },
  Accepted: {
    badge: "bg-info/12 text-info dark:bg-info/15",
    dot: "bg-info",
  },
  Rejected: {
    badge: "bg-destructive/12 text-destructive dark:bg-destructive/15",
    dot: "bg-destructive",
  },
  Completed: {
    badge: "bg-success/12 text-success dark:bg-success/15",
    dot: "bg-success",
  },
  Cancelled: {
    badge: "bg-muted text-muted-foreground dark:bg-muted/60",
    dot: "bg-muted-foreground",
  },
};

export const AVATAR_PALETTE = [
  "bg-orange-100 text-orange-700 dark:bg-orange-500/20 dark:text-orange-300",
  "bg-pink-100 text-pink-700 dark:bg-pink-500/20 dark:text-pink-300",
  "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
  "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
] as const;
