import { requireUser } from "@/lib/auth";
import {
  getNotifications,
  getUnreadNotificationsCount,
} from "@/lib/data/queries";
import { AppShell } from "@/components/layout/app-shell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireUser();
  const [notifications, unreadCount] = await Promise.all([
    getNotifications(),
    getUnreadNotificationsCount(),
  ]);

  return (
    <AppShell
      profile={profile}
      notifications={notifications}
      unreadCount={unreadCount}
    >
      {children}
    </AppShell>
  );
}
