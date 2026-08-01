import { requireRole } from "@/lib/auth";
import { getDoctors } from "@/lib/data/queries";
import { DoctorsView } from "@/components/admin/doctors-view";
import { PageHeader } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export default async function AdminDoctorsPage() {
  await requireRole(["admin"]);
  const doctors = await getDoctors();

  return (
    <>
      <PageHeader
        title="Doctors"
        description="Manage the medical staff, specializations and availability."
      />
      <DoctorsView doctors={doctors} />
    </>
  );
}
