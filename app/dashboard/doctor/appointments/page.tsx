import { requireRole } from "@/lib/auth";
import { getDoctorAppointments } from "@/lib/data/queries";
import { AppointmentsView } from "@/components/appointments/appointments-view";
import { PageHeader } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function DoctorAppointmentsPage() {
  await requireRole(["doctor"]);
  const appointments = await getDoctorAppointments();

  return (
    <>
      <PageHeader
        title="My Appointments"
        description="Accept, reject or complete your appointments."
      />
      <AppointmentsView appointments={appointments} mode="doctor" />
    </>
  );
}
