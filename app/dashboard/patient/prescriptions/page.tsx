import { requireRole } from "@/lib/auth";
import { getPatientPrescriptions } from "@/lib/data/queries";
import { PrescriptionsView } from "@/components/patient/prescriptions-view";
import { PageHeader } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function PatientPrescriptionsPage() {
  await requireRole(["patient"]);
  const prescriptions = await getPatientPrescriptions();

  return (
    <>
      <PageHeader
        title="Prescriptions"
        description="Medications prescribed by your doctors."
      />
      <PrescriptionsView prescriptions={prescriptions} />
    </>
  );
}
