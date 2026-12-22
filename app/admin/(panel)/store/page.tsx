import { Suspense } from "react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { STORE_DEFAULTS } from "@/lib/store";
import { Card, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { SmallForm } from "@/components/admin/SmallForm";
import { saveStoreDetails } from "./actions";

export const metadata = { title: "Store details" };

export default function StoreDetailsPage() {
  return (
    <>
      <PageHeader title="Store details">
        Used in the footer, the Our Store, Contact and FAQ pages, every WhatsApp button, and the “Stay in the loop” buttons on the homepage.
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Details />
      </Suspense>
    </>
  );
}

async function Details() {
  await requireAdmin(["OWNER", "MANAGER"]);
  const s = (await db.storeSettings.findUnique({ where: { id: "store" } })) ?? { ...STORE_DEFAULTS };
  const field = (name: keyof typeof s, label: string, hint: string, placeholder = "") => (
    <label className="block">
      <span className="label">{label}</span>
      <input name={name} defaultValue={String(s[name] ?? "")} placeholder={placeholder} className="field" />
      <span className="mt-1 block text-xs text-muted">{hint}</span>
    </label>
  );
  return (
    <Card className="max-w-3xl">
      <SmallForm action={saveStoreDetails} submitLabel="Save store details">
        <div className="mb-6 space-y-5">
          <label className="block">
            <span className="label">Store address</span>
            <textarea name="address" defaultValue={s.address} rows={2} required className="field" />
          </label>
          <div className="grid gap-5 sm:grid-cols-2">
            {field("phone", "Phone number", "10-digit mobile, shown in the footer and on Our Store.", "9500108280")}
            {field("whatsapp", "WhatsApp number", "Every “WhatsApp us” button opens a chat with this number.", "9500108280")}
          </div>
          <h2 className="pt-2 font-serif text-xl">Payments</h2>
          <p className="-mt-3 text-sm text-muted">
            Customers can always choose “Order on WhatsApp”: the order is saved, they send it to your WhatsApp number above, and you mark the payment as received on the order.
          </p>
          {field("upiId", "UPI ID (optional)", "With this filled in, WhatsApp orders also show a “Pay by UPI app” button with the amount filled in, and your UPI ID to copy.", "shopname@okhdfcbank")}
          <label className="flex cursor-pointer items-start gap-3">
            <input type="checkbox" name="codEnabled" defaultChecked={s.codEnabled} className="mt-1 size-4 accent-plum" />
            <span>
              <span className="block font-medium">Offer Cash on Delivery</span>
              <span className="text-xs text-muted">Untick to hide Cash on Delivery at checkout.</span>
            </span>
          </label>
          <h2 className="pt-2 font-serif text-xl">Social links</h2>
          <p className="-mt-3 text-sm text-muted">A button only shows on the website once its link is filled in.</p>
          {field("instagramUrl", "Instagram", "e.g. https://www.instagram.com/your-shop", "https://www.instagram.com/…")}
          {field("facebookUrl", "Facebook", "e.g. https://www.facebook.com/your-shop", "https://www.facebook.com/…")}
          {field("youtubeUrl", "YouTube", "e.g. https://www.youtube.com/@your-shop", "https://www.youtube.com/@…")}
        </div>
      </SmallForm>
    </Card>
  );
}
