import { requireRole } from "@/lib/auth";
import { getPatientRecords } from "@/lib/data/queries";
import { RecordsView } from "@/components/records/records-view";
import { PageHeader } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function PatientRecordsPage() {
  await requireRole(["patient"]);
  const records = await getPatientRecords();

  return (
    <>
      <PageHeader
        title="Medical Records"
        description="Your complete medical history from our doctors."
      />
      <RecordsView records={records} />
    </>
  );
}
