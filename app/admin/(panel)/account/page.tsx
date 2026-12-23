import Link from "next/link";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/session";
import { Card, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { PasswordForm } from "./PasswordForm";

export const metadata = { title: "My account" };

export default function AccountPage() {
  return (
    <>
      <PageHeader title="My account" />
      <Suspense fallback={<TableSkeleton />}>
        <Account />
      </Suspense>
    </>
  );
}

async function Account() {
  const admin = await requireAdmin();
  return (
    <div className="grid max-w-xl gap-5">
      <Card>
        <p className="font-medium">{admin.name}</p>
        <p className="text-muted">
          {admin.email} · {admin.role.charAt(0) + admin.role.slice(1).toLowerCase()}
        </p>
      </Card>
      {admin.role === "OWNER" && (
        <Card>
          <h2 className="mb-1 font-serif text-xl">Admin logins</h2>
          <p className="mb-3 text-sm text-muted">Give another email and password access to this admin, or switch someone&apos;s access off.</p>
          <Link href="/admin/team" className="btn-outline">
            Manage admin logins
          </Link>
        </Card>
      )}
      <Card>
        <h2 className="mb-1 font-serif text-xl">Change password</h2>
        <p className="mb-4 text-sm text-muted">Changing it signs you out on every other phone and computer.</p>
        <PasswordForm />
      </Card>
    </div>
  );
}
