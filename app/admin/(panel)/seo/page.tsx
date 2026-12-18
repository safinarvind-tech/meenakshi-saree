import { Suspense } from "react";
import { requireAdmin } from "@/lib/session";
import { getCommonSeo } from "@/lib/pages";
import { Card, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { SmallForm } from "@/components/admin/SmallForm";
import { saveCommonSeo } from "./actions";

export const metadata = { title: "SEO" };

export default function SeoPage() {
  return (
    <>
      <PageHeader title="SEO">One text and keyword list for every product. You don&apos;t need to fill anything in for each product.</PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <CommonSeo />
      </Suspense>
    </>
  );
}

async function CommonSeo() {
  await requireAdmin(["OWNER", "MANAGER"]);
  const seo = await getCommonSeo();
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Card>
        <SmallForm action={saveCommonSeo} submitLabel="Save" className="space-y-5">
          <div>
            <label htmlFor="heading" className="label">
              Heading (optional)
            </label>
            <input
              id="heading"
              name="heading"
              defaultValue={seo.heading}
              maxLength={120}
              className="field"
              placeholder="Handwoven silk from Mylapore, since 1972"
            />
          </div>
          <div>
            <label htmlFor="text" className="label">
              Text shown under every product
            </label>
            <textarea
              id="text"
              name="text"
              defaultValue={seo.text}
              rows={8}
              maxLength={5000}
              className="field"
              placeholder="A few lines about your shop, your sarees and how you deliver. Search engines read this on every product page."
            />
            <p className="mt-1.5 text-sm text-muted">Also used as the Google description for products that have no description of their own.</p>
          </div>
          <div>
            <label htmlFor="keywords" className="label">
              Keywords
            </label>
            <textarea
              id="keywords"
              name="keywords"
              defaultValue={seo.keywords}
              rows={4}
              className="field"
              placeholder="kanchipuram silk sarees, silk sarees chennai, mylapore saree shop, wedding silk sarees"
            />
            <p className="mt-1.5 text-sm text-muted">
              Separate with commas or put one per line. Added to every product page, together with the product&apos;s own name, colour and category.
            </p>
          </div>
        </SmallForm>
      </Card>
      <Card className="h-fit text-sm">
        <h2 className="mb-2 font-serif text-lg">Where this shows</h2>
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>The heading and text appear on every product page, under the product, before &quot;You may also love&quot;.</li>
          <li>Leave both empty to show nothing there.</li>
          <li>Changes show on the website straight away.</li>
        </ul>
      </Card>
    </div>
  );
}
