"use client";

import * as React from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationPopover } from "@/components/notifications/notification-popover";
import type { Notification, Profile } from "@/types";

export function Header({
  profile,
  notifications,
  unreadCount,
  onOpenMenu,
}: {
  profile: Profile;
  notifications: Notification[];
  unreadCount: number;
  onOpenMenu: () => void;
}) {
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b bg-background/80 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onOpenMenu}
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </Button>
        <div className="leading-tight">
          <p className="text-sm font-semibold">Welcome back</p>
          <p className="text-xs text-muted-foreground">{profile.full_name}</p>
        </div>
      </div>

      <div className="flex items-center gap-1">
        <NotificationPopover
          notifications={notifications}
          unreadCount={unreadCount}
        />
        <ThemeToggle />
      </div>
    </header>
  );
}
