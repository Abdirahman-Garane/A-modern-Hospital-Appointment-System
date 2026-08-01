"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Trash2, UserRound } from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar } from "@/components/shared/avatar";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deletePatient } from "@/lib/actions/admin";
import { useDebounce } from "@/hooks/use-debounce";
import type { PatientWithProfile } from "@/types";

export function PatientsView({ patients }: { patients: PatientWithProfile[] }) {
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 200);
  const [deleteTarget, setDeleteTarget] = React.useState<PatientWithProfile | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = debounced.toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.profile.full_name.toLowerCase().includes(q) ||
        (p.profile.email ?? "").toLowerCase().includes(q)
    );
  }, [patients, debounced]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deletePatient(deleteTarget.id);
    setDeleting(false);
    if (!res.success) toast.error(res.error);
    else toast.success(res.message);
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-4">
      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Search patients by name or email…"
        className="w-full sm:max-w-xs"
        aria-label="Search patients"
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="No patients found"
          description="Patients appear here once they register and create a profile."
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Patient</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Blood group</TableHead>
                <TableHead>Gender</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((patient) => (
                <TableRow key={patient.id}>
                  <TableCell>
                    <Link
                      href={`/dashboard/admin/patients/${patient.id}`}
                      className="flex items-center gap-2.5 hover:underline"
                    >
                      <Avatar
                        name={patient.profile.full_name}
                        src={patient.profile.avatar_url}
                        className="size-8"
                      />
                      <span className="font-medium">{patient.profile.full_name}</span>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="leading-tight text-sm">
                      <p>{patient.profile.email}</p>
                      <p className="text-xs text-muted-foreground">
                        {patient.profile.phone ?? "No phone"}
                      </p>
                    </div>
                  </TableCell>
                  <TableCell>
                    {patient.blood_group ? (
                      <Badge variant="secondary">{patient.blood_group}</Badge>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>{patient.profile.gender ?? "—"}</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/dashboard/admin/patients/${patient.id}`}>
                          <UserRound className="size-3.5" /> View
                        </Link>
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteTarget(patient)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete patient?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes {deleteTarget?.profile.full_name} and all associated
              appointments and records. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
              disabled={deleting}
            >
              {deleting && <Loader2 className="size-4 animate-spin" />}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
