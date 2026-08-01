import { requireRole } from "@/lib/auth";
import { getAvailableDoctors } from "@/lib/data/queries";
import { DoctorsListView } from "@/components/patient/doctors-view";
import { PageHeader } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function PatientDoctorsPage() {
  await requireRole(["patient"]);
  const doctors = await getAvailableDoctors({});

  return (
    <>
      <PageHeader
        title="Find a Doctor"
        description="Browse our specialists and book an appointment."
      />
      <DoctorsListView doctors={doctors} />
    </>
  );
}
