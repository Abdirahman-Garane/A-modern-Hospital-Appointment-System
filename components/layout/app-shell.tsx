"use client";

import * as React from "react";
import { Header } from "@/components/layout/header";
import { MobileSidebar, SidebarContent } from "@/components/layout/sidebar";
import type { Notification, Profile } from "@/types";

export function AppShell({
  profile,
  notifications,
  unreadCount,
  children,
}: {
  profile: Profile;
  notifications: Notification[];
  unreadCount: number;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  return (
    <div className="flex min-h-dvh">
      <aside className="hidden w-72 shrink-0 border-r bg-background lg:block">
        <div className="sticky top-0 h-dvh">
          <SidebarContent profile={profile} />
        </div>
      </aside>

      <MobileSidebar
        profile={profile}
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          profile={profile}
          notifications={notifications}
          unreadCount={unreadCount}
          onOpenMenu={() => setMobileOpen(true)}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto w-full max-w-6xl space-y-6">{children}</div>
        </main>
      </div>
    </div>
  );
}
