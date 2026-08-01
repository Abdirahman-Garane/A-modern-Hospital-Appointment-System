import Link from "next/link";
import { requireRole } from "@/lib/auth";
import {
  getAdminStats,
  getAppointments,
  getAppointmentsTrend,
  getDoctorsBySpecialization,
  getRecentAuditLogs,
} from "@/lib/data/queries";
import { PageHeader } from "@/components/shared/empty-state";
import { StatCard } from "@/components/shared/stat-card";
import { AppointmentsTrendChart, SpecializationChart } from "@/components/charts/charts";
import { AppointmentsTable } from "@/components/appointments/appointments-table";
import {
  Activity,
  CalendarCheck,
  CalendarClock,
  Clock,
  Stethoscope,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  await requireRole(["admin"]);
  const today = new Date().toISOString().slice(0, 10);

  const [stats, trend, specializations, todaysAppointments, auditLogs] =
    await Promise.all([
      getAdminStats(),
      getAppointmentsTrend(14),
      getDoctorsBySpecialization(),
      getAppointments({ date: today, limit: 5 }),
      getRecentAuditLogs(6),
    ]);

  return (
    <>
      <PageHeader
        title="Admin Dashboard"
        description="Hospital overview and key operational metrics."
      >
        <Button asChild>
          <Link href="/dashboard/admin/doctors?add=1">Add doctor</Link>
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total Doctors" value={stats.totalDoctors} icon={Stethoscope} />
        <StatCard label="Total Patients" value={stats.totalPatients} icon={Users} />
        <StatCard label="Today's Appointments" value={stats.todaysAppointments} icon={CalendarClock} />
        <StatCard label="Completed" value={stats.completedAppointments} icon={CalendarCheck} />
        <StatCard label="Pending" value={stats.pendingAppointments} icon={Clock} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Appointments — last 14 days</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/admin/appointments">View all</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <AppointmentsTrendChart data={trend} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Doctors by specialization</CardTitle>
            <Activity className="size-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {specializations.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                No doctors yet
              </p>
            ) : (
              <SpecializationChart data={specializations} />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Today&apos;s appointments</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard/admin/appointments">Manage</Link>
            </Button>
          </CardHeader>
          <CardContent>
            {todaysAppointments.length > 0 ? (
              <AppointmentsTable
                appointments={todaysAppointments}
                role="admin"
                context="admin"
              />
            ) : (
              <p className="py-12 text-center text-sm text-muted-foreground">
                No appointments scheduled for today.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="text-base">Recent activity</CardTitle>
          </CardHeader>
          <CardContent>
            {auditLogs.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted-foreground">
                No recent activity
              </p>
            ) : (
              <ul className="space-y-3">
                {auditLogs.map((log) => (
                  <li key={log.id} className="flex items-start gap-3">
                    <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-info" />
                    <div className="min-w-0">
                      <p className="truncate text-sm">{log.action}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(log.created_at).toLocaleString()}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
