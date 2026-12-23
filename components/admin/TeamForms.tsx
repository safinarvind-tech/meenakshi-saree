"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { addAdmin, removeAdmin, setAdminActive, setAdminPassword, setAdminRole, type TeamState } from "@/app/admin/(panel)/team/actions";
import type { AdminRole } from "@/generated/prisma/client";
import { ADMIN_ROLES as ROLES, ROLE_INFO } from "@/lib/admin-roles";

function Message({ state }: { state: TeamState }) {
  if (state.error)
    return (
      <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
        {state.error}
      </p>
    );
  if (state.message)
    return (
      <p role="status" className="rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        {state.message}
      </p>
    );
  return null;
}

/** Owner: create a login for another email address. */
export function AddAdminForm() {
  const [state, action, pending] = useActionState(addAdmin, {});
  const form = useRef<HTMLFormElement>(null);
  const [role, setRole] = useState<AdminRole>("STAFF");
  useEffect(() => {
    if (state.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="add-name" className="label">
            Name
          </label>
          <input id="add-name" name="name" required minLength={2} maxLength={80} autoComplete="off" className="field" />
        </div>
        <div>
          <label htmlFor="add-email" className="label">
            Email
          </label>
          <input id="add-email" name="email" type="email" required autoComplete="off" className="field" />
        </div>
      </div>
      <div>
        <label htmlFor="add-password" className="label">
          Password (at least 10 characters)
        </label>
        <input
          id="add-password"
          name="password"
          type="text"
          required
          minLength={10}
          autoComplete="new-password"
          spellCheck={false}
          className="field font-mono"
        />
        <p className="mt-1 text-xs text-muted">Share it with them privately. They can change it later under My account.</p>
      </div>
      <fieldset>
        <legend className="label">What they can do</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {ROLES.map((r) => (
            <label key={r} className={`cursor-pointer rounded-xl border p-3 text-sm ${role === r ? "border-plum bg-tint" : "border-line"}`}>
              <span className="flex items-center gap-2 font-medium">
                <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="accent-plum" />
                {ROLE_INFO[r].label}
              </span>
              <span className="mt-1 block text-xs text-muted">{ROLE_INFO[r].can}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Message state={state} />
      <button className="btn-primary" disabled={pending}>
        {pending ? "Adding…" : "Add login"}
      </button>
    </form>
  );
}

/** Owner: role, on/off, new password and remove, for one other admin. */
export function AdminRowControls({ id, name, role, active }: { id: string; name: string; role: AdminRole; active: boolean }) {
  const [state, setState] = useState<TeamState>({});
  const [pending, start] = useTransition();
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const run = (fn: () => Promise<TeamState>) => start(async () => setState(await fn()));
  const link = "cursor-pointer text-sm text-plum underline underline-offset-2 disabled:opacity-50";

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="sr-only" htmlFor={`role-${id}`}>
          Role for {name}
        </label>
        <select
          id={`role-${id}`}
          value={role}
          disabled={pending}
          onChange={(e) => run(() => setAdminRole(id, e.target.value as AdminRole))}
          className="field w-auto py-1.5 text-sm"
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_INFO[r].label}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={pending}
          className={link}
          onClick={() => {
            if (active && !window.confirm(`Switch off ${name}'s login? They are signed out at once and can't log in until you switch it back on.`)) return;
            run(() => setAdminActive(id, !active));
          }}
        >
          {active ? "Switch off" : "Switch on"}
        </button>
        <button type="button" disabled={pending} className={link} onClick={() => setShowPassword(!showPassword)}>
          New password
        </button>
        <button
          type="button"
          disabled={pending}
          className="cursor-pointer text-sm text-danger underline underline-offset-2 disabled:opacity-50"
          onClick={() => {
            if (!window.confirm(`Remove ${name}'s login for good?`)) return;
            run(() => removeAdmin(id));
          }}
        >
          Remove
        </button>
      </div>
      {showPassword && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(async () => {
              const r = await setAdminPassword(id, password);
              if (r.ok) {
                setPassword("");
                setShowPassword(false);
              }
              return r;
            });
          }}
        >
          <label className="sr-only" htmlFor={`pw-${id}`}>
            New password for {name}
          </label>
          <input
            id={`pw-${id}`}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={10}
            required
            autoComplete="new-password"
            spellCheck={false}
            placeholder="New password (10+ characters)"
            className="field w-64 py-1.5 font-mono text-sm"
          />
          <button className="btn-primary py-1.5 text-sm" disabled={pending}>
            Save
          </button>
        </form>
      )}
      <Message state={state} />
    </div>
  );
}
