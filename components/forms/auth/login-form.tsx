"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useActionState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { loginSchema, type LoginValues } from "@/lib/validations";
import { login, type AuthState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const searchParams = useSearchParams();
  const registered = searchParams.get("registered") === "1";
  const confirmPending = searchParams.get("confirm") === "1";
  const pendingEmail = searchParams.get("email") ?? "";

  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    login,
    null
  );

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  React.useEffect(() => {
    if (state?.error) {
      if (/not confirmed/i.test(state.error)) {
        toast.error("Email not confirmed yet — check your inbox (and spam) for the confirmation link.");
      } else {
        toast.error(state.error);
      }
    }
  }, [state]);

  function onSubmit(values: LoginValues) {
    const fd = new FormData();
    fd.append("email", values.email);
    fd.append("password", values.password);
    React.startTransition(() => formAction(fd));
  }

  return (
    <div className="space-y-6">
      {registered && (
        <div className="rounded-lg border border-success/30 bg-success/10 px-4 py-3 text-sm text-success">
          Account created successfully — you can now sign in.
        </div>
      )}

      {confirmPending && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-sm text-foreground">
          <p className="font-medium">Almost there — check your inbox.</p>
          <p className="mt-1 text-muted-foreground">
            We sent a confirmation link to{" "}
            <span className="font-medium text-foreground">{pendingEmail || "your email"}</span>. Click it
            to activate your account, then sign in below.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@hospital.com"
            aria-invalid={!!errors.email || !!state?.fieldErrors?.email}
            {...register("email")}
          />
          {(errors.email || state?.fieldErrors?.email) && (
            <p className="text-xs text-destructive">
              {errors.email?.message ?? state?.fieldErrors?.email?.[0]}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <span className="text-xs text-muted-foreground">Min 6 characters</span>
          </div>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            aria-invalid={!!errors.password || !!state?.fieldErrors?.password}
            {...register("password")}
          />
          {(errors.password || state?.fieldErrors?.password) && (
            <p className="text-xs text-destructive">
              {errors.password?.message ?? state?.fieldErrors?.password?.[0]}
            </p>
          )}
        </div>

        <Button type="submit" className="w-full" size="lg" disabled={pending}>
          {pending && <Loader2 className="size-4 animate-spin" />}
          Sign in
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link href="/register" className="font-medium text-foreground underline-offset-4 hover:underline">
          Create one
        </Link>
      </p>
    </div>
  );
}
