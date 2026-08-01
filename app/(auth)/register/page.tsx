import type { Metadata } from "next";
import { RegisterForm } from "@/components/forms/auth/register-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-sm text-muted-foreground">
          Join as a patient or a doctor. Takes less than a minute.
        </p>
      </div>
      <RegisterForm />
    </div>
  );
}
