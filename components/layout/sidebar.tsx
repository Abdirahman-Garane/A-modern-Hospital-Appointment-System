"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { HeartPulse, LogOut, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { navConfig } from "@/components/layout/nav-config";
import { Avatar } from "@/components/shared/avatar";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/actions/auth";
import type { Profile } from "@/types";

export function SidebarContent({
  profile,
  onNavigate,
}: {
  profile: Profile;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const items = navConfig[profile.role];

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 px-5">
        <span className="flex size-9 items-center justify-center rounded-xl bg-foreground text-background">
          <HeartPulse className="size-5" />
        </span>
        <div className="leading-tight">
          <p className="text-[15px] font-semibold tracking-tight">MediCare Pro</p>
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            {profile.role} portal
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto scrollbar-thin px-3 py-2">
        {items.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <item.icon className="size-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t p-3">
        <Link
          href={
            profile.role === "patient"
              ? "/dashboard/patient/profile"
              : profile.role === "doctor"
                ? "/dashboard/doctor/profile"
                : "/dashboard/admin/settings"
          }
          onClick={onNavigate}
          className="mb-1 flex items-center gap-3 rounded-lg px-3 py-2 transition-colors hover:bg-muted"
        >
          <Avatar name={profile.full_name} src={profile.avatar_url} className="size-8" />
          <div className="min-w-0 leading-tight">
            <p className="truncate text-sm font-medium">{profile.full_name}</p>
            <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
          </div>
        </Link>
        <form action={signOut}>
          <Button variant="ghost" size="sm" className="w-full justify-start gap-2 text-muted-foreground">
            <LogOut className="size-4" />
            Sign out
          </Button>
        </form>
      </div>
    </div>
  );
}

export function MobileSidebar({
  profile,
  open,
  onClose,
}: {
  profile: Profile;
  open: boolean;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="absolute inset-y-0 left-0 w-72 border-r bg-background shadow-xl">
        <button
          className="absolute right-3 top-4 rounded-md p-1 text-muted-foreground hover:bg-muted"
          onClick={onClose}
          aria-label="Close menu"
        >
          <X className="size-5" />
        </button>
        <SidebarContent profile={profile} onNavigate={onClose} />
      </div>
    </div>
  );
}
