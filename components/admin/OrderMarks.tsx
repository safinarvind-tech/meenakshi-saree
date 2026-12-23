"use client";

import { useActionState, useState } from "react";
import { BadgeCheck, Check, Clock } from "lucide-react";
import { PAYMENT_MODES } from "@/lib/payment-modes";
import type { MarkState } from "@/app/admin/(panel)/orders/actions";

type Action = (prev: MarkState, fd: FormData) => Promise<MarkState>;

/** Now, as a value for <input type="datetime-local">, in Indian time. */
const nowLocal = () => new Date().toLocaleString("sv-SE", { timeZone: "Asia/Kolkata" }).slice(0, 16).replace(" ", "T");

function Yes({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-emerald-800">
      <Check className="size-3.5" /> {children}
    </span>
  );
}
function No({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-amber-800">
      <Clock className="size-3.5" /> {children}
    </span>
  );
}

/** A small dialog in the middle of the screen; the date and time must be filled in to save. */
function Panel({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-ink/40 p-4" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 text-left text-base text-ink shadow-xl" role="dialog" aria-modal="true">
        {children}
        <button type="button" onClick={onClose} className="mt-2 w-full py-2 text-sm text-muted hover:text-ink">
          Close
        </button>
      </div>
    </div>
  );
}

const small = "cursor-pointer text-xs text-plum underline underline-offset-2 hover:text-ink";

/**
 * Payment received or not. Marking it received asks how it was paid and the exact date and time.
 * `online`: paid through Razorpay, recorded automatically, can't be undone here.
 */
export function PaymentMark({
  action,
  received,
  mode,
  online,
  cancelled,
  compact = false,
}: {
  action: Action;
  received: boolean;
  mode: string | null;
  online: boolean;
  cancelled: boolean;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // Kept in state so a refused save (e.g. a future date) doesn't clear what was chosen
  const [modeValue, setModeValue] = useState(mode ?? "");
  const [at, setAt] = useState("");
  const [state, formAction, pending] = useActionState(async (prev: MarkState, fd: FormData) => {
    const res = await action(prev, fd);
    if (res.ok) setOpen(false);
    return res;
  }, {});
  if (cancelled) return <span className="text-xs text-muted">Order cancelled</span>;
  const openPanel = () => {
    setAt(nowLocal());
    setModeValue(mode ?? "");
    setOpen(true);
  };

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {received ? <Yes>Received</Yes> : <No>Not received</No>}
        {!compact && received && mode && <span className="text-sm">{mode}</span>}
        {!(received && online) && (
          <button type="button" onClick={openPanel} className={small}>
            {received ? "Change" : "Mark received"}
          </button>
        )}
      </div>
      <Panel open={open} onClose={() => setOpen(false)}>
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="received" value="yes" />
          <p className="font-medium">Payment received</p>
          <label className="block text-sm">
            How was it paid?
            <select name="mode" required value={modeValue} onChange={(e) => setModeValue(e.target.value)} className="field mt-1 py-2">
              <option value="" disabled>
                Choose…
              </option>
              {PAYMENT_MODES.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            Date and time received
            <input type="datetime-local" name="at" required value={at} onChange={(e) => setAt(e.target.value)} className="field mt-1 py-2" />
          </label>
          {state.error && (
            <p className="text-sm text-danger" role="alert">
              {state.error}
            </p>
          )}
          <button className="btn-primary w-full py-2 text-sm" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        </form>
        {received && !online && (
          <form action={formAction} className="mt-2">
            <input type="hidden" name="received" value="no" />
            <button className="w-full py-1.5 text-sm text-danger hover:underline" disabled={pending}>
              Mark as not received
            </button>
          </form>
        )}
      </Panel>
    </div>
  );
}

/** The green tick for an order the shop has confirmed. */
export function VerifiedTick({ verified }: { verified: boolean }) {
  return verified ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-white">
      <BadgeCheck className="size-3.5" /> Verified
    </span>
  ) : (
    <No>Not verified</No>
  );
}

/**
 * Verified yes/no. Many people place orders, only some are real: the shop verifies an order after speaking to the customer.
 * `compact`: a one-tap Verify button for the orders list.
 */
export function VerifyMark({ action, verified, cancelled, compact = false }: { action: Action; verified: boolean; cancelled: boolean; compact?: boolean }) {
  const [state, formAction, pending] = useActionState(action, {});
  if (cancelled) return <span className="text-xs text-muted">{compact ? "—" : "Order cancelled"}</span>;
  const target = <input type="hidden" name="verified" value={verified ? "no" : "yes"} />;
  if (compact) {
    return verified ? (
      <VerifiedTick verified />
    ) : (
      <form action={formAction}>
        {target}
        <button
          className="inline-flex items-center gap-1 rounded-full border border-emerald-600 px-2.5 py-1 text-xs font-medium whitespace-nowrap text-emerald-700 hover:bg-emerald-50"
          disabled={pending}
        >
          <BadgeCheck className="size-3.5" /> {pending ? "Saving…" : "Verify"}
        </button>
        {state.error && <p className="mt-1 text-xs text-danger">{state.error}</p>}
      </form>
    );
  }
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-x-2 gap-y-1">
      {target}
      <VerifiedTick verified={verified} />
      {verified ? (
        <button
          className={small}
          disabled={pending}
          onClick={(e) => {
            if (!confirm("Mark this order as not verified? It will stop counting in the dashboard figures.")) e.preventDefault();
          }}
        >
          Mark as not verified
        </button>
      ) : (
        <button className="btn-primary px-4 py-1.5 text-sm" disabled={pending}>
          <BadgeCheck className="size-4" /> {pending ? "Saving…" : "Verify order"}
        </button>
      )}
      {state.error && (
        <p className="w-full text-sm text-danger" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}

/** Delivered yes/no. Marking it delivered asks for the exact date and time. */
export function DeliveryMark({ action, delivered, cancelled }: { action: Action; delivered: boolean; cancelled: boolean }) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState("");
  const [state, formAction, pending] = useActionState(async (prev: MarkState, fd: FormData) => {
    const res = await action(prev, fd);
    if (res.ok) setOpen(false);
    return res;
  }, {});
  if (cancelled) return <span className="text-xs text-muted">—</span>;

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {delivered ? <Yes>Yes</Yes> : <No>No</No>}
        <button
          type="button"
          onClick={() => {
            setAt(nowLocal());
            setOpen(true);
          }}
          className={small}
        >
          {delivered ? "Change" : "Mark delivered"}
        </button>
      </div>
      <Panel open={open} onClose={() => setOpen(false)}>
        <form action={formAction} className="space-y-3">
          <input type="hidden" name="delivered" value="yes" />
          <p className="font-medium">Delivered to the customer</p>
          <label className="block text-sm">
            Date and time delivered
            <input type="datetime-local" name="at" required value={at} onChange={(e) => setAt(e.target.value)} className="field mt-1 py-2" />
          </label>
          {state.error && (
            <p className="text-sm text-danger" role="alert">
              {state.error}
            </p>
          )}
          <button className="btn-primary w-full py-2 text-sm" disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </button>
        </form>
        {delivered && (
          <form action={formAction} className="mt-2">
            <input type="hidden" name="delivered" value="no" />
            <button className="w-full py-1.5 text-sm text-danger hover:underline" disabled={pending}>
              Mark as not delivered
            </button>
          </form>
        )}
      </Panel>
    </div>
  );
}
