import { requireRole } from "@/lib/auth";
import { getHospitalSettings } from "@/lib/data/queries";
import { PageHeader } from "@/components/shared/empty-state";
import { SettingsForm } from "@/components/forms/settings-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2 } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requireRole(["admin"]);
  const settings = await getHospitalSettings();

  return (
    <>
      <PageHeader
        title="Hospital Settings"
        description="Configure your hospital information shown across the system."
      />
      <div className="mx-auto max-w-2xl">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Building2 className="size-4 text-muted-foreground" />
              Hospital information
            </CardTitle>
          </CardHeader>
          <CardContent>
            {settings ? (
              <SettingsForm settings={settings} />
            ) : (
              <p className="py-10 text-center text-sm text-muted-foreground">
                Settings not found. Run the schema.sql file.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
