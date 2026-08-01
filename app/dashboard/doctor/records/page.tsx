import { requireRole } from "@/lib/auth";
import { getDoctorRecords } from "@/lib/data/queries";
import { RecordsView } from "@/components/records/records-view";
import { PageHeader } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function DoctorRecordsPage() {
  await requireRole(["doctor"]);
  const records = await getDoctorRecords();

  return (
    <>
      <PageHeader
        title="Medical Records"
        description="All medical records you have created."
      />
      <RecordsView records={records} showPatient />
    </>
  );
}
