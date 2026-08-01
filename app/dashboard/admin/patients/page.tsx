import { requireRole } from "@/lib/auth";
import { getPatients } from "@/lib/data/queries";
import { PatientsView } from "@/components/admin/patients-view";
import { PageHeader } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function AdminPatientsPage() {
  await requireRole(["admin"]);
  const patients = await getPatients();

  return (
    <>
      <PageHeader
        title="Patients"
        description="All registered patients and their contact information."
      />
      <PatientsView patients={patients} />
    </>
  );
}
