import Link from "next/link";
import { Suspense } from "react";
import { Search } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDate, formatINR, orderNumber } from "@/lib/format";
import { PageHeader, TableSkeleton } from "@/components/admin/ui";

export const metadata = { title: "Search" };

export default function AdminSearchPage({ searchParams }: PageProps<"/admin/search">) {
  return (
    <>
      <PageHeader title="Search">Products, orders, customers, categories, blog posts, FAQs and customer stories.</PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Results searchParams={searchParams} />
      </Suspense>
    </>
  );
}

type Hit = { href: string; title: string; detail?: string; external?: boolean };

async function Results({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireAdmin();
  const raw = (await searchParams).q;
  const q = (Array.isArray(raw) ? raw[0] : raw ?? "").trim().slice(0, 80);

  const box = (
    <form action="/admin/search" role="search" className="mb-6 flex max-w-xl gap-2">
      <label htmlFor="admin-q" className="sr-only">
        Search
      </label>
      <input id="admin-q" name="q" defaultValue={q} type="search" autoFocus placeholder="Saree name, SKU, order SM00012, phone…" className="field" enterKeyHint="search" />
      <button className="btn-primary shrink-0 px-4" aria-label="Search">
        <Search className="size-[18px]" />
      </button>
    </form>
  );
  if (q.length < 2) return <>{box}<p className="text-muted">Type at least 2 letters.</p></>;

  const has = { contains: q, mode: "insensitive" as const };
  const digits = q.replace(/\D/g, "");
  const orderNo = /^(sm)?\s*0*\d+$/i.test(q) ? Number(q.replace(/\D/g, "")) : null;

  const [products, orders, customers, categories, posts, faqs, stories] = await Promise.all([
    db.product.findMany({ where: { OR: [{ name: has }, { sku: has }, { slug: has }] }, take: 20, orderBy: { createdAt: "desc" }, select: { id: true, name: true, sku: true, price: true, status: true } }),
    db.order.findMany({
      where: {
        OR: [
          { name: has },
          { email: has },
          ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : []),
          ...(orderNo != null && orderNo <= 2147483647 ? [{ number: orderNo }] : []),
        ],
      },
      take: 20,
      orderBy: { createdAt: "desc" },
      select: { id: true, number: true, name: true, phone: true, total: true, status: true, createdAt: true },
    }),
    db.customer.findMany({
      where: { OR: [{ name: has }, { email: has }, ...(digits.length >= 4 ? [{ phone: { contains: digits } }] : [])] },
      take: 20,
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, phone: true, email: true },
    }),
    db.category.findMany({ where: { OR: [{ name: has }, { slug: has }] }, take: 20, select: { id: true, name: true, slug: true, parent: { select: { name: true } } } }),
    db.blogPost.findMany({ where: { OR: [{ title: has }, { slug: has }] }, take: 20, select: { id: true, title: true, published: true } }),
    db.faq.findMany({ where: { OR: [{ question: has }, { answer: has }] }, take: 20, select: { id: true, question: true } }),
    db.testimonial.findMany({ where: { OR: [{ name: has }, { quote: has }] }, take: 20, select: { id: true, name: true, quote: true } }),
  ]);

  const groups: { title: string; hits: Hit[] }[] = [
    { title: "Products", hits: products.map((p) => ({ href: `/admin/products/${p.id}`, title: p.name, detail: `${p.sku} · ${formatINR(p.price)} · ${p.status.toLowerCase()}` })) },
    {
      title: "Orders",
      hits: orders.map((o) => ({ href: `/admin/orders/${o.id}`, title: `${orderNumber(o.number)} · ${o.name}`, detail: `${o.phone} · ${formatINR(o.total)} · ${o.status.toLowerCase()} · ${formatDate(o.createdAt)}` })),
    },
    { title: "Customers", hits: customers.map((c) => ({ href: `tel:+91${c.phone}`, title: c.name || c.phone, detail: [c.phone, c.email].filter(Boolean).join(" · "), external: true })) },
    { title: "Categories", hits: categories.map((c) => ({ href: "/admin/categories", title: c.name, detail: c.parent ? `Inside ${c.parent.name}` : "Main category" })) },
    { title: "Blog posts", hits: posts.map((p) => ({ href: `/admin/blog/${p.id}`, title: p.title, detail: p.published ? "Published" : "Draft" })) },
    { title: "FAQs", hits: faqs.map((f) => ({ href: "/admin/faqs", title: f.question })) },
    { title: "Customer stories", hits: stories.map((s) => ({ href: "/admin/stories", title: s.name, detail: s.quote.slice(0, 90) })) },
  ].filter((g) => g.hits.length);

  return (
    <>
      {box}
      {groups.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center text-muted">Nothing found for “{q}”.</div>
      ) : (
        <div className="space-y-6">
          {groups.map((g) => (
            <section key={g.title}>
              <h2 className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">
                {g.title} <span className="opacity-70">{g.hits.length}</span>
              </h2>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl bg-white">
                {g.hits.map((h, i) => (
                  <li key={i}>
                    {h.external ? (
                      <a href={h.href} className="block p-4 hover:bg-mist/60">
                        <Row h={h} />
                      </a>
                    ) : (
                      <Link href={h.href} className="block p-4 hover:bg-mist/60">
                        <Row h={h} />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function Row({ h }: { h: Hit }) {
  return (
    <>
      <p className="font-medium">{h.title}</p>
      {h.detail && <p className="mt-0.5 truncate text-sm text-muted">{h.detail}</p>}
    </>
  );
}
