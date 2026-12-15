import Link from "next/link";
import { Suspense } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { Card, PageHeader, TableSkeleton } from "@/components/admin/ui";
import { SmallForm } from "@/components/admin/SmallForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deleteCategory, moveCategory, saveCategory } from "../settings-actions";

export const metadata = { title: "Categories" };

export default function CategoriesPage() {
  return (
    <>
      <PageHeader title="Categories">
        Main categories (Sarees, Kurtis…) appear in the top menu and as tabs in “Shop by Category” on the homepage. Sub-categories
        (Kanchipuram, Soft Silk…) appear as the smaller buttons under each tab.
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Categories />
      </Suspense>
    </>
  );
}

type Cat = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  menuLabel: string | null;
  parentId: string | null;
  visible: boolean;
  showInMenu: boolean;
  showOnHome: boolean;
  _count: { products: number; children: number };
};

const small = "mb-1 block text-xs text-muted";
const iconBtn = "grid size-9 cursor-pointer place-items-center rounded-lg text-muted hover:bg-mist hover:text-ink disabled:cursor-default disabled:opacity-30";

function Fields({ c, mains, isMain }: { c?: Cat; mains: Cat[]; isMain: boolean }) {
  return (
    <>
      <input type="hidden" name="flags" value="1" />
      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className={small}>Name</span>
          <input name="name" defaultValue={c?.name} required placeholder={isMain ? "e.g. Kurtis" : "e.g. Kanchipuram"} className="field py-2" />
        </label>
        <label className="block">
          <span className={small}>Inside</span>
          <select name="parentId" defaultValue={c?.parentId ?? ""} className="field py-2" disabled={!!c && c._count.children > 0}>
            <option value="">Nothing (main category)</option>
            {mains
              .filter((m) => m.id !== c?.id)
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
          </select>
        </label>
        {isMain && (
          <label className="block">
            <span className={small}>Shorter name for the top menu (optional)</span>
            <input name="menuLabel" defaultValue={c?.menuLabel ?? ""} placeholder="e.g. Women's" className="field py-2" />
          </label>
        )}
        <label className="block">
          <span className={small}>Web address (leave empty to make it from the name)</span>
          <input name="slug" defaultValue={c?.slug} placeholder="auto" className="field py-2" />
        </label>
        <label className="block sm:col-span-2">
          <span className={small}>Short description (shown on its shop page)</span>
          <input name="description" defaultValue={c?.description ?? ""} className="field py-2" />
        </label>
      </div>
      <div className="mb-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" name="visible" defaultChecked={c?.visible ?? true} className="size-4 accent-plum" /> Show on the website
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="showInMenu" defaultChecked={c?.showInMenu ?? true} className="size-4 accent-plum" />
          {isMain ? "Show in the top menu" : "Show in the phone menu"}
        </label>
        {isMain && (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="showOnHome" defaultChecked={c?.showOnHome ?? true} className="size-4 accent-plum" /> Show in “Shop by
            Category” on the homepage
          </label>
        )}
      </div>
    </>
  );
}

function Tags({ c, isMain }: { c: Cat; isMain: boolean }) {
  const tags = [
    !c.visible && "Hidden from website",
    c.visible && !c.showInMenu && (isMain ? "Not in menu" : "Not in phone menu"),
    c.visible && isMain && !c.showOnHome && "Not on homepage",
  ].filter(Boolean) as string[];
  return tags.map((t) => (
    <span key={t} className="rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
      {t}
    </span>
  ));
}

function Row({ c, mains, isMain, first, last, total }: { c: Cat; mains: Cat[]; isMain: boolean; first: boolean; last: boolean; total: number }) {
  const canDelete = c._count.children === 0;
  return (
    <div>
      {/* Edit panel opens with a hidden checkbox, so this needs no JavaScript */}
      <input type="checkbox" id={`edit-${c.id}`} className="peer sr-only" />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 max-sm:basis-full">
          <span className={isMain ? "font-serif text-2xl" : "text-base font-medium"}>{c.name}</span>
          {isMain && c.menuLabel && <span className="text-xs text-muted">menu: “{c.menuLabel}”</span>}
          <Link href={`/admin/products?category=${c.id}`} className="text-sm text-muted underline-offset-4 hover:underline">
            {total} {total === 1 ? "product" : "products"}
          </Link>
          <Tags c={c} isMain={isMain} />
        </span>
        <span className="flex items-center gap-1 max-sm:-ml-2">
          <form action={moveCategory.bind(null, c.id, "up")}>
            <button className={iconBtn} disabled={first} aria-label={`Move ${c.name} up`} title="Move up">
              <ArrowUp className="size-4" />
            </button>
          </form>
          <form action={moveCategory.bind(null, c.id, "down")}>
            <button className={iconBtn} disabled={last} aria-label={`Move ${c.name} down`} title="Move down">
              <ArrowDown className="size-4" />
            </button>
          </form>
          <Link href={`/shop?category=${c.slug}`} target="_blank" className={iconBtn} aria-label={`See ${c.name} on the website`} title="See on website">
            <ExternalLink className="size-4" />
          </Link>
          <label htmlFor={`edit-${c.id}`} className={iconBtn} title="Edit" aria-label={`Edit ${c.name}`}>
            <Pencil className="size-4" />
          </label>
          <Link href={`/admin/products/new?category=${c.id}`} className="btn-outline ml-1 px-3 py-1.5 text-sm whitespace-nowrap">
            <Plus className="size-4" /> Add product
          </Link>
        </span>
      </div>
      <div className="mt-4 hidden rounded-xl border border-line bg-mist/60 p-4 peer-checked:block">
        <SmallForm action={saveCategory.bind(null, c.id)} submitLabel="Save changes">
          <Fields c={c} mains={mains} isMain={isMain} />
        </SmallForm>
        <div className="mt-4 border-t border-line pt-3 text-sm">
          {canDelete ? (
            <form action={deleteCategory.bind(null, c.id)}>
              <ConfirmButton
                message={`Delete “${c.name}”? Its ${total} products stay in the shop, without a category.`}
                className="cursor-pointer py-1 text-danger hover:underline"
              >
                Delete this category
              </ConfirmButton>
            </form>
          ) : (
            <p className="text-muted">To delete this category, first delete or move its sub-categories.</p>
          )}
        </div>
      </div>
    </div>
  );
}

async function Categories() {
  await requireAdmin();
  const all: Cat[] = await db.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      slug: true,
      description: true,
      menuLabel: true,
      parentId: true,
      visible: true,
      showInMenu: true,
      showOnHome: true,
      _count: { select: { products: true, children: true } },
    },
  });
  const mains = all.filter((c) => !c.parentId);
  const noCategory = await db.product.count({ where: { categoryId: null } });

  return (
    <div className="space-y-4">
      {mains.map((m, i) => {
        const subs = all.filter((c) => c.parentId === m.id);
        const total = m._count.products + subs.reduce((n, s) => n + s._count.products, 0);
        return (
          <Card key={m.id}>
            <Row c={m} mains={mains} isMain first={i === 0} last={i === mains.length - 1} total={total} />

            <div className="mt-4 border-t border-line pt-3">
              <p className="mb-1 text-xs tracking-[0.12em] text-muted uppercase">
                Sub-categories {subs.length > 0 ? `(${subs.length})` : ""}
              </p>
              {subs.length === 0 && <p className="py-2 text-sm text-muted">None yet. Products can go straight into {m.name}, or add sub-categories below.</p>}
              <ul className="divide-y divide-line/70">
                {subs.map((s, j) => (
                  <li key={s.id} className="py-2.5 pl-3">
                    <Row c={s} mains={mains} isMain={false} first={j === 0} last={j === subs.length - 1} total={s._count.products} />
                  </li>
                ))}
              </ul>
              <SmallForm action={saveCategory.bind(null, null)} submitLabel="Add" resetOnSuccess className="mt-3 flex flex-wrap items-center gap-2">
                <input type="hidden" name="parentId" value={m.id} />
                <input
                  name="name"
                  required
                  placeholder={`New sub-category in ${m.name}`}
                  aria-label={`New sub-category in ${m.name}`}
                  className="field max-w-xs flex-1 py-2"
                />
              </SmallForm>
            </div>
          </Card>
        );
      })}

      <Card className="border-2 border-dashed border-line bg-transparent! shadow-none!">
        <h2 className="mb-1 font-serif text-2xl">Add a main category</h2>
        <p className="mb-4 text-sm text-muted">For example “Silk Dhotis” or “Festive Gifting”. It appears in the menu and on the homepage once it has products.</p>
        <SmallForm action={saveCategory.bind(null, null)} submitLabel="Add main category" resetOnSuccess>
          <Fields mains={mains} isMain />
        </SmallForm>
      </Card>

      {noCategory > 0 && (
        <p className="text-sm text-muted">
          <Link href="/admin/products?category=none" className="underline underline-offset-4">
            {noCategory} {noCategory === 1 ? "product has" : "products have"} no category
          </Link>{" "}
          and only show under “Shop all”.
        </p>
      )}
    </div>
  );
}
