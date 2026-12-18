import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink, Star, Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { getProductFormData } from "@/lib/product-form-data";
import { requireAdmin } from "@/lib/session";
import { PageHeader, TableSkeleton } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteProduct, deleteProductImage, makeCoverImage, saveProduct } from "../actions";

export const metadata = { title: "Edit product" };

export default function EditProductPage({ params, searchParams }: PageProps<"/admin/products/[id]">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <EditProduct params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditProduct({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await requireAdmin();
  const { id } = await params;
  const created = (await searchParams).created === "1";
  const product = await db.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } } } });
  if (!product) notFound();
  const formData = await getProductFormData(product);
  const onSite = product.status === "ACTIVE" || product.status === "SOLD_OUT";

  return (
    <>
      <PageHeader
        title={product.name}
        action={
          onSite ? (
            <Link href={`/product/${product.slug}`} target="_blank" className="btn-outline">
              View in store <ExternalLink className="size-4" />
            </Link>
          ) : null
        }
      >
        <Link href="/admin/products" className="hover:underline">
          ← All products
        </Link>
      </PageHeader>

      {created && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-800">
          <span>Product saved{onSite ? " and now showing in the shop" : ". It is hidden, so customers can't see it yet"}.</span>
          <Link href="/admin/products/new" className="btn-primary px-4 py-2 text-sm">
            Add another product
          </Link>
        </div>
      )}

      {product.images.length > 0 && (
        <section className="mb-6 rounded-2xl bg-white p-6">
          <h2 className="mb-4 font-serif text-xl">Current photos</h2>
          <div className="flex flex-wrap gap-4">
            {product.images.map((img, i) => (
              <div key={img.id} className="w-28">
                <div className={`relative h-36 overflow-hidden rounded-xl bg-soft ${i === 0 ? "ring-2 ring-plum" : ""}`}>
                  <Image src={img.url} alt="" fill sizes="112px" className="object-cover object-top" />
                  {i === 0 && <span className="absolute top-1.5 left-1.5 rounded-full bg-plum px-2 py-0.5 text-xs text-white">Main</span>}
                </div>
                <div className="mt-2 flex justify-between">
                  {i > 0 ? (
                    <form action={makeCoverImage.bind(null, img.id)}>
                      <button className="flex items-center gap-1 text-xs text-muted hover:text-ink" title="Make main photo">
                        <Star className="size-3.5" /> Main
                      </button>
                    </form>
                  ) : (
                    <span />
                  )}
                  <form action={deleteProductImage.bind(null, img.id)}>
                    <button className="text-muted hover:text-danger" title="Delete photo" aria-label="Delete photo">
                      <Trash2 className="size-4" />
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <ProductForm product={product} {...formData} action={saveProduct.bind(null, product.id)} />

      {admin.role === "OWNER" && (
        <form action={deleteProduct.bind(null, product.id)} className="mt-10 rounded-2xl border border-danger/30 bg-white p-6">
          <h2 className="font-serif text-xl text-danger">Delete product</h2>
          <p className="mt-1 text-sm text-muted">
            It leaves the website, the stock totals and homepage sections. Products that have orders are kept in the order history.
          </p>
          <ConfirmButton
            message="Delete this product? This cannot be undone."
            className="btn mt-4 border border-danger text-danger hover:bg-danger hover:text-white"
          >
            Delete product
          </ConfirmButton>
        </form>
      )}
    </>
  );
}
