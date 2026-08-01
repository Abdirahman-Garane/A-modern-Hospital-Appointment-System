import { requireRole } from "@/lib/auth";
import {
  getAdminStats,
  getAppointments,
  getAppointmentsTrend,
  getDoctorPerformance,
  getDoctorsBySpecialization,
  getMonthlySignups,
} from "@/lib/data/queries";
import { PageHeader } from "@/components/shared/empty-state";
import {
  AppointmentsTrendChart,
  DoctorPerformanceChart,
  MonthlySignupsChart,
  SpecializationChart,
} from "@/components/charts/charts";
import { StatCard } from "@/components/shared/stat-card";
import { Activity, CalendarDays, DollarSign, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function AdminReportsPage() {
  await requireRole(["admin"]);

  const [stats, trend, performance, specializations, monthly, appointments] =
    await Promise.all([
      getAdminStats(),
      getAppointmentsTrend(30),
      getDoctorPerformance(),
      getDoctorsBySpecialization(),
      getMonthlySignups(),
      getAppointments(),
    ]);

  const statusCounts = ["Pending", "Accepted", "Rejected", "Completed", "Cancelled"].map(
    (status) => ({
      name: status,
      value: appointments.filter((a) => a.status === status).length,
    })
  );

  return (
    <>
      <PageHeader
        title="Reports & Analytics"
        description="Appointment analytics, patient statistics and doctor performance."
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Appointments" value={appointments.length} icon={CalendarDays} />
        <StatCard label="Completed" value={stats.completedAppointments} icon={Activity} />
        <StatCard label="Total Patients" value={stats.totalPatients} icon={Users} />
        <StatCard
          label="Revenue (completed)"
          value={`$${Number(stats.totalRevenue).toLocaleString(undefined, {
            maximumFractionDigits: 0,
          })}`}
          icon={DollarSign}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Appointments — last 30 days</CardTitle>
          </CardHeader>
          <CardContent>
            <AppointmentsTrendChart data={trend} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Doctor performance</CardTitle>
          </CardHeader>
          <CardContent>
            {performance.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                No appointment data yet
              </p>
            ) : (
              <DoctorPerformanceChart data={performance} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sign-ups — last 6 months</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlySignupsChart data={monthly} />
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Doctors by specialization</CardTitle>
            </CardHeader>
            <CardContent>
              {specializations.length === 0 ? (
                <p className="py-10 text-center text-sm text-muted-foreground">No data</p>
              ) : (
                <SpecializationChart data={specializations} />
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Appointment status distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {statusCounts.map((s) => (
                  <div key={s.name} className="rounded-xl bg-muted p-4 text-center">
                    <p className="text-2xl font-semibold">{s.value}</p>
                    <p className="mt-1 text-xs font-medium text-muted-foreground">{s.name}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
