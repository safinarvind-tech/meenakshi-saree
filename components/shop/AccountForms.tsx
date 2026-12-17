"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { changePassword, login, register, updateProfile, type AccountState } from "@/app/(shop)/account/actions";

function Field({ label, name, error, children, hint }: { label: string; name: string; error?: string; children: React.ReactNode; hint?: string }) {
  return (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      {children}
      {hint && !error && <p className="mt-1.5 text-xs text-muted">{hint}</p>}
      {error && (
        <p id={`${name}-error`} className="mt-1.5 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function PasswordInput({ name, autoComplete, error }: { name: string; autoComplete: string; error?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        id={name}
        name={name}
        type={show ? "text" : "password"}
        autoComplete={autoComplete}
        required
        maxLength={100}
        className={`field pr-12 ${error ? "border-danger" : ""}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center text-muted hover:text-ink"
        aria-label={show ? "Hide password" : "Show password"}
      >
        {show ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
      </button>
    </div>
  );
}

const input = (error?: string) => `field ${error ? "border-danger" : ""}`;

function Banner({ state }: { state: AccountState }) {
  if (state.error) return <p className="rounded-lg bg-danger/10 px-4 py-3 text-sm text-danger" role="alert">{state.error}</p>;
  return null;
}

export function LoginForm({ next, whatsappUrl }: { next: string; whatsappUrl: string }) {
  const [state, action, pending] = useActionState(login, {});
  const e = state.errors ?? {};
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Banner state={state} />
      <Field label="Mobile number" name="phone" error={e.phone}>
        <input id="phone" name="phone" defaultValue={v.phone} type="tel" inputMode="numeric" autoComplete="tel-national" required placeholder="10-digit mobile" className={input(e.phone)} />
      </Field>
      <Field label="Password" name="password">
        <PasswordInput name="password" autoComplete="current-password" />
      </Field>
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Logging in…" : "Log in"}
      </button>
      <p className="text-center text-sm text-muted">
        Forgot your password?{" "}
        <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="text-plum underline underline-offset-4">
          Message us on WhatsApp
        </a>{" "}
        and we&apos;ll reset it.
      </p>
      <p className="border-t border-line pt-4 text-center text-sm">
        New here?{" "}
        <Link href={`/account/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-plum underline underline-offset-4">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(register, {});
  const e = state.errors ?? {};
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      <Banner state={state} />
      <Field label="Your name" name="name" error={e.name}>
        <input id="name" name="name" defaultValue={v.name} autoComplete="name" required maxLength={80} className={input(e.name)} />
      </Field>
      <Field label="Mobile number" name="phone" error={e.phone} hint="You'll log in with this number.">
        <input id="phone" name="phone" defaultValue={v.phone} type="tel" inputMode="numeric" autoComplete="tel-national" required placeholder="10-digit mobile" className={input(e.phone)} />
      </Field>
      <Field label="Email (optional)" name="email" error={e.email}>
        <input id="email" name="email" defaultValue={v.email} type="email" autoComplete="email" maxLength={200} className={input(e.email)} />
      </Field>
      <Field label="Password" name="password" error={e.password} hint="At least 8 characters.">
        <PasswordInput name="password" autoComplete="new-password" error={e.password} />
      </Field>
      <Field label="Type the password again" name="confirm" error={e.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" error={e.confirm} />
      </Field>
      <button className="btn-primary w-full" disabled={pending}>
        {pending ? "Creating your account…" : "Create account"}
      </button>
      <p className="border-t border-line pt-4 text-center text-sm">
        Already have an account?{" "}
        <Link href={`/account/login${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`} className="font-medium text-plum underline underline-offset-4">
          Log in
        </Link>
      </p>
    </form>
  );
}

function Saved({ state, pending }: { state: AccountState; pending: boolean }) {
  if (pending) return null;
  if (state.error) return <span className="text-sm text-danger">{state.error}</span>;
  if (state.ok) return <span className="text-sm text-emerald-700">{state.message}</span>;
  return null;
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState(updateProfile, {});
  const e = state.errors ?? {};
  const v = state.values ?? {};
  return (
    <form action={action} className="space-y-4">
      <Field label="Name" name="name" error={e.name}>
        <input id="name" name="name" defaultValue={v.name ?? name} autoComplete="name" required maxLength={80} className={input(e.name)} />
      </Field>
      <Field label="Email (optional)" name="email" error={e.email}>
        <input id="email" name="email" type="email" defaultValue={v.email ?? email} autoComplete="email" maxLength={200} className={input(e.email)} />
      </Field>
      <div className="flex items-center gap-3">
        <button className="btn-primary px-6" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </button>
        <Saved state={state} pending={pending} />
      </div>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePassword, {});
  const e = state.errors ?? {};
  return (
    <form action={action} className="space-y-4" key={state.ok ? "done" : "form"}>
      <Field label="Current password" name="current" error={e.current}>
        <PasswordInput name="current" autoComplete="current-password" error={e.current} />
      </Field>
      <Field label="New password" name="password" error={e.password} hint="At least 8 characters.">
        <PasswordInput name="password" autoComplete="new-password" error={e.password} />
      </Field>
      <Field label="Type the new password again" name="confirm" error={e.confirm}>
        <PasswordInput name="confirm" autoComplete="new-password" error={e.confirm} />
      </Field>
      <div className="flex items-center gap-3">
        <button className="btn-outline px-6" disabled={pending}>
          {pending ? "Saving…" : "Change password"}
        </button>
        <Saved state={state} pending={pending} />
      </div>
    </form>
  );
}
