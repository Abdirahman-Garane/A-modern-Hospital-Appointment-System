import { requireRole } from "@/lib/auth";
import { getDoctorPatients } from "@/lib/data/queries";
import { DoctorPatientsView } from "@/components/doctor/patients-view";
import { PageHeader } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function DoctorPatientsPage() {
  await requireRole(["doctor"]);
  const patients = await getDoctorPatients();

  return (
    <>
      <PageHeader
        title="My Patients"
        description="Patients who have booked appointments with you."
      />
      <DoctorPatientsView patients={patients} />
    </>
  );
}
