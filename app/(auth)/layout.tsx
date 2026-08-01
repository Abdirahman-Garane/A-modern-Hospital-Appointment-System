import { HeartPulse } from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-surface px-4 py-10">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 right-0 size-96 rounded-full bg-info/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 size-96 rounded-full bg-success/10 blur-3xl" />
      </div>

      <div className="relative z-10 mb-6 flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-2xl bg-foreground text-background">
          <HeartPulse className="size-6" />
        </span>
        <div className="leading-tight">
          <p className="text-xl font-semibold tracking-tight">MediCare Pro</p>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Hospital Appointment System
          </p>
        </div>
      </div>

      <div className="relative z-10 w-full max-w-md rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
        {children}
      </div>

      <p className="relative z-10 mt-8 text-center text-xs text-muted-foreground">
        Secure, role-based access for administrators, doctors and patients.
      </p>
    </div>
  );
}
