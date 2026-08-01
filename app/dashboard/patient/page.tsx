import Link from "next/link";
import { requireRole } from "@/lib/auth";
import {
  getPatientAppointments,
  getPatientDashboardStats,
} from "@/lib/data/queries";
import { PageHeader } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { AppointmentsTable } from "@/components/appointments/appointments-table";
import {
  CalendarCheck,
  CalendarClock,
  ClipboardList,
  Pill,
  Plus,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function PatientDashboardPage() {
  await requireRole(["patient"]);
  const today = new Date().toISOString().slice(0, 10);

  const [stats, upcoming] = await Promise.all([
    getPatientDashboardStats(),
    getPatientAppointments({ status: "Accepted", date: today }),
  ]);

  return (
    <>
      <PageHeader
        title="Patient Dashboard"
        description="Your health, appointments and prescriptions at a glance."
      >
        <Button asChild>
          <Link href="/dashboard/patient/doctors">
            <Plus className="size-4" /> Book appointment
          </Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Upcoming appointments"
          value={stats.upcomingAppointments}
          icon={CalendarClock}
        />
        <StatCard
          label="Past appointments"
          value={stats.previousAppointments}
          icon={CalendarCheck}
        />
        <StatCard
          label="Medical records"
          value={stats.medicalRecords}
          icon={ClipboardList}
        />
        <StatCard
          label="Active prescriptions"
          value={stats.activePrescriptions}
          icon={Pill}
        />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Today&apos;s appointments</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/patient/appointments">
              <Users className="mr-1 size-3.5" /> All appointments
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {upcoming.length > 0 ? (
            <AppointmentsTable
              appointments={upcoming}
              role="patient"
              context="patient"
            />
          ) : (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No appointments scheduled for today.
            </p>
          )}
        </CardContent>
      </Card>
    </>
  );
}
