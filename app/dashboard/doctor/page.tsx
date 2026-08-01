import Link from "next/link";
import { requireRole } from "@/lib/auth";
import {
  getDoctorDashboardStats,
  getDoctorAppointments,
} from "@/lib/data/queries";
import { PageHeader } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { AppointmentsTable } from "@/components/appointments/appointments-table";
import {
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function DoctorDashboardPage() {
  await requireRole(["doctor"]);
  const today = new Date().toISOString().slice(0, 10);

  const [stats, todays] = await Promise.all([
    getDoctorDashboardStats(),
    getDoctorAppointments({ date: today }),
  ]);

  return (
    <>
      <PageHeader
        title="Doctor Dashboard"
        description="Your schedule and upcoming consultations."
      >
        <Button variant="outline" asChild>
          <Link href="/dashboard/doctor/records">
            <ClipboardList className="size-4" /> Medical records
          </Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Today's appointments"
          value={stats.todaysAppointments}
          icon={CalendarClock}
          hint="Pending & accepted"
        />
        <StatCard
          label="Upcoming patients"
          value={stats.upcomingAppointments}
          icon={Users}
          hint="Accepted, from today"
        />
        <StatCard
          label="Completed consultations"
          value={stats.completedConsultations}
          icon={CheckCircle2}
        />
        <StatCard
          label="Pending requests"
          value={stats.pendingRequests}
          icon={Clock}
        />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">Today&apos;s schedule</CardTitle>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/doctor/appointments">
              <CalendarCheck className="mr-1 size-3.5" /> All appointments
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {todays.length > 0 ? (
            <AppointmentsTable
              appointments={todays}
              role="doctor"
              context="doctor"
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
