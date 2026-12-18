import Link from "next/link";
import { Suspense } from "react";
import { getProductFormData } from "@/lib/product-form-data";
import { requireAdmin } from "@/lib/session";
import { PageHeader, TableSkeleton } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { saveProduct } from "../actions";

export const metadata = { title: "Add product" };

export default function NewProductPage({ searchParams }: PageProps<"/admin/products/new">) {
  return (
    <>
      <PageHeader title="Add product">
        <Link href="/admin/products" className="hover:underline">
          ← All products
        </Link>
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <NewProductForm searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function NewProductForm({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const sp = await searchParams;
  const formData = await getProductFormData();
  const { categories } = formData;
  const wanted = typeof sp.category === "string" ? sp.category : undefined;
  const preset = categories.find((c) => c.id === wanted);
  return (
    <>
      {preset && (
        <p className="mb-4 rounded-xl bg-tint px-4 py-3 text-sm">
          Adding to{" "}
          <strong>
            {preset.parentId ? `${categories.find((c) => c.id === preset.parentId)?.name} → ` : ""}
            {preset.name}
          </strong>
          . You can change the category below.
        </p>
      )}
      <ProductForm {...formData} defaultCategoryId={preset?.id} action={saveProduct.bind(null, null)} />
    </>
  );
}
