"use client";

import { useState, useTransition } from "react";
import { resetCustomerPassword, type ResetState } from "@/app/admin/(panel)/customers/actions";

/** Admin: make a new password for a customer who forgot theirs, then share it on WhatsApp. */
export function ResetCustomerPassword({ customerId, name, phone }: { customerId: string; name: string; phone: string }) {
  const [state, setState] = useState<ResetState>({});
  const [pending, start] = useTransition();

  if (state.password) {
    const msg = `Hi ${name}, your new password for the Sri Meenakshi Silk House website is: ${state.password}\nPlease log in and change it under My account.`;
    return (
      <span className="block text-xs">
        New password: <code className="rounded bg-tint px-1.5 py-0.5 text-sm font-semibold text-plum select-all">{state.password}</code>{" "}
        <a href={`https://wa.me/91${phone}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noopener noreferrer" className="text-plum underline">
          Send on WhatsApp
        </a>
      </span>
    );
  }
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Make a new password for ${name}? Their old password will stop working.`)) return;
        start(async () => setState(await resetCustomerPassword(customerId)));
      }}
      className="cursor-pointer text-xs text-plum underline underline-offset-2 disabled:opacity-50"
    >
      {pending ? "Making…" : state.error ?? "Reset password"}
    </button>
  );
}
