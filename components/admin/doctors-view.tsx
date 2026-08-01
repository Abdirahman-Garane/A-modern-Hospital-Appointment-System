"use client";

import * as React from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Trash2, UserRound } from "lucide-react";
import { SearchInput } from "@/components/shared/search-input";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar } from "@/components/shared/avatar";
import { AvailabilityBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { DoctorForm } from "@/components/forms/doctor-form";
import { createDoctor, deleteDoctor, updateDoctor } from "@/lib/actions/admin";
import { useDebounce } from "@/hooks/use-debounce";
import type { DoctorWithProfile } from "@/types";

export function DoctorsView({ doctors }: { doctors: DoctorWithProfile[] }) {
  const [search, setSearch] = React.useState("");
  const debounced = useDebounce(search, 200);

  const [addOpen, setAddOpen] = React.useState(false);
  const [editDoctor, setEditDoctor] = React.useState<DoctorWithProfile | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<DoctorWithProfile | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const filtered = React.useMemo(() => {
    const q = debounced.toLowerCase();
    if (!q) return doctors;
    return doctors.filter((d) =>
      d.profile.full_name.toLowerCase().includes(q)
    );
  }, [doctors, debounced]);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await deleteDoctor(deleteTarget.id);
    setDeleting(false);
    if (!res.success) toast.error(res.error);
    else toast.success(res.message);
    setDeleteTarget(null);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search doctors by name…"
          className="w-full sm:max-w-xs"
          aria-label="Search doctors"
        />
        <Button onClick={() => setAddOpen(true)}>
          <Plus className="size-4" />
          Add doctor
        </Button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={UserRound}
          title="No doctors found"
          description="Add your first doctor to get started."
          action={
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="size-4" /> Add doctor
            </Button>
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Doctor</TableHead>
                <TableHead>Specialization</TableHead>
                <TableHead>Experience</TableHead>
                <TableHead>Fee</TableHead>
                <TableHead>Availability</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((doctor) => (
                <TableRow key={doctor.id}>
                  <TableCell>
                    <Link
                      href={`/dashboard/admin/doctors/${doctor.id}`}
                      className="flex items-center gap-2.5 hover:underline"
                    >
                      <Avatar
                        name={doctor.profile.full_name}
                        src={doctor.profile.avatar_url}
                        className="size-8"
                      />
                      <div className="leading-tight">
                        <p className="font-medium">{doctor.profile.full_name}</p>
                        <p className="text-xs text-muted-foreground">
                          {doctor.profile.email}
                        </p>
                      </div>
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{doctor.specialization}</Badge>
                  </TableCell>
                  <TableCell>{doctor.experience_years ?? "—"} yrs</TableCell>
                  <TableCell>
                    {doctor.consultation_fee != null
                      ? `$${Number(doctor.consultation_fee).toFixed(2)}`
                      : "—"}
                  </TableCell>
                  <TableCell>
                    <AvailabilityBadge status={doctor.availability_status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/dashboard/admin/doctors/${doctor.id}`}>
                          <UserRound className="size-3.5" /> View
                        </Link>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setEditDoctor(doctor)}
                      >
                        <Pencil className="size-3.5" /> Edit
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setDeleteTarget(doctor)}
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

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add doctor</DialogTitle>
            <DialogDescription>
              A login account is created for the doctor. Share the temporary password shown after saving.
            </DialogDescription>
          </DialogHeader>
          <DoctorForm
            action={createDoctor}
            submitLabel="Create doctor account"
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editDoctor} onOpenChange={(o) => !o && setEditDoctor(null)}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit doctor</DialogTitle>
            <DialogDescription>Update doctor information.</DialogDescription>
          </DialogHeader>
          {editDoctor && (
            <DoctorForm action={updateDoctor} doctor={editDoctor} submitLabel="Save changes" />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete doctor?</AlertDialogTitle>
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
