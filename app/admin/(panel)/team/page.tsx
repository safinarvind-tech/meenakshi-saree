import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate } from "@/lib/format";
import { Card, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { AddAdminForm, AdminRowControls } from "@/components/admin/TeamForms";
import { ROLE_INFO } from "@/lib/admin-roles";

export const metadata = { title: "Admin logins" };

export default function TeamPage() {
  return (
    <>
      <PageHeader title="Admin logins">Give other people their own email and password for this admin, and choose what each one can do.</PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Team />
      </Suspense>
    </>
  );
}

async function Team() {
  const me = await requireAdmin(["OWNER"]);
  const admins = await db.adminUser.findMany({
    orderBy: [{ active: "desc" }, { createdAt: "asc" }],
    select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true },
  });
  return (
    <div className="grid max-w-4xl gap-5">
      <Card>
        <h2 className="mb-4 font-serif text-xl">People with access</h2>
        <ul className="divide-y divide-line">
          {admins.map((a) => (
            <li key={a.id} className={`py-4 first:pt-0 last:pb-0 ${a.active ? "" : "opacity-60"}`}>
              <div className="mb-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="font-medium">{a.name}</span>
                <span className="text-sm text-muted">{a.email}</span>
                <span className="rounded-full bg-tint px-2 py-0.5 text-[11px] font-medium text-plum">{ROLE_INFO[a.role].label}</span>
                {!a.active && <span className="rounded-full bg-danger/10 px-2 py-0.5 text-[11px] font-medium text-danger">Switched off</span>}
                {a.id === me.id && <span className="text-xs text-muted">(you)</span>}
              </div>
              <p className="mb-2 text-xs text-muted">
                {a.lastLoginAt ? `Last logged in ${formatDate(a.lastLoginAt)}` : "Has not logged in yet"} · added {formatDate(a.createdAt)}
              </p>
              {a.id === me.id ? (
                <p className="text-sm text-muted">Change your own password under My account.</p>
              ) : (
                <AdminRowControls id={a.id} name={a.name} role={a.role} active={a.active} />
              )}
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <h2 className="mb-1 font-serif text-xl">Add a login</h2>
        <p className="mb-4 text-sm text-muted">They log in at /admin with this email and password.</p>
        <AddAdminForm />
      </Card>
    </div>
  );
}
