import { requireRole } from "@/lib/auth";
import { getPatientAppointments } from "@/lib/data/queries";
import { AppointmentsView } from "@/components/appointments/appointments-view";
import { PageHeader } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function PatientAppointmentsPage() {
  await requireRole(["patient"]);
  const appointments = await getPatientAppointments();

  return (
    <>
      <PageHeader
        title="My Appointments"
        description="Track the status of your appointments."
      />
      <AppointmentsView appointments={appointments} mode="patient" />
    </>
  );
}
