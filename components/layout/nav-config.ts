import type { LucideIcon } from "lucide-react";
import {
  Activity,
  CalendarDays,
  ClipboardList,
  FileText,
  LayoutDashboard,
  Pill,
  Plus,
  Settings,
  Stethoscope,
  Users,
  UserRound,
} from "lucide-react";
import type { Role } from "@/types";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
}

export const roleHomePage: Record<Role, string> = {
  admin: "/dashboard/admin",
  doctor: "/dashboard/doctor",
  patient: "/dashboard/patient",
};

export const navConfig: Record<Role, NavItem[]> = {
  admin: [
    { label: "Overview", href: "/dashboard/admin", icon: LayoutDashboard },
    { label: "Doctors", href: "/dashboard/admin/doctors", icon: Stethoscope },
    { label: "Patients", href: "/dashboard/admin/patients", icon: Users },
    { label: "Appointments", href: "/dashboard/admin/appointments", icon: CalendarDays },
    { label: "Reports", href: "/dashboard/admin/reports", icon: Activity },
    { label: "Settings", href: "/dashboard/admin/settings", icon: Settings },
  ],
  doctor: [
    { label: "Overview", href: "/dashboard/doctor", icon: LayoutDashboard },
    { label: "Appointments", href: "/dashboard/doctor/appointments", icon: CalendarDays },
    { label: "My Patients", href: "/dashboard/doctor/patients", icon: Users },
    { label: "Medical Records", href: "/dashboard/doctor/records", icon: ClipboardList },
    { label: "Profile", href: "/dashboard/doctor/profile", icon: UserRound },
  ],
  patient: [
    { label: "Overview", href: "/dashboard/patient", icon: LayoutDashboard },
    { label: "Find a Doctor", href: "/dashboard/patient/doctors", icon: Stethoscope },
    { label: "My Appointments", href: "/dashboard/patient/appointments", icon: CalendarDays },
    { label: "Medical Records", href: "/dashboard/patient/records", icon: FileText },
    { label: "Prescriptions", href: "/dashboard/patient/prescriptions", icon: Pill },
    { label: "Profile", href: "/dashboard/patient/profile", icon: UserRound },
  ],
};

export const quickActions: Record<Role, { label: string; href: string; icon: LucideIcon }[]> = {
  admin: [{ label: "Add Doctor", href: "/dashboard/admin/doctors?action=add", icon: Plus }],
  doctor: [
    { label: "Appointments", href: "/dashboard/doctor/appointments", icon: CalendarDays },
    { label: "Records", href: "/dashboard/doctor/records", icon: ClipboardList },
  ],
  patient: [{ label: "Book Appointment", href: "/dashboard/patient/doctors", icon: Plus }],
};
