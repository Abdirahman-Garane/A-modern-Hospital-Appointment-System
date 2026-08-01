import { requireRole } from "@/lib/auth";
import { getAppointments } from "@/lib/data/queries";
import { AppointmentsView } from "@/components/appointments/appointments-view";
import { PageHeader } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function AdminAppointmentsPage() {
  await requireRole(["admin"]);
  const appointments = await getAppointments();

  return (
    <>
      <PageHeader
        title="Appointments"
        description="View, filter and manage all hospital appointments."
      />
      <AppointmentsView appointments={appointments} mode="admin" />
    </>
  );
}
