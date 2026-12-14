import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { formatDay } from "@/lib/blog";
import { Empty, PageHeader, TableSkeleton } from "@/components/admin/ui";

export const metadata = { title: "Blog" };

export default function BlogAdminPage() {
  return (
    <>
      <PageHeader
        title="Blog"
        action={
          <Link href="/admin/blog/new" className="btn-primary">
            <Plus className="size-4" /> Write a post
          </Link>
        }
      >
        Articles about sarees, care tips and news. Published posts appear at /blog.
      </PageHeader>
      <Suspense fallback={<TableSkeleton />}>
        <Posts />
      </Suspense>
    </>
  );
}

async function Posts() {
  await requireAdmin(["OWNER", "MANAGER"]);
  const posts = await db.blogPost.findMany({
    orderBy: [{ updatedAt: "desc" }],
    take: 200,
    select: { id: true, title: true, coverImage: true, published: true, publishedAt: true, updatedAt: true },
  });
  if (posts.length === 0) return <Empty>No posts yet. Tap “Write a post” to start.</Empty>;
  return (
    <ul className="divide-y divide-line/60 overflow-hidden rounded-2xl bg-white">
      {posts.map((p) => (
        <li key={p.id}>
          <Link href={`/admin/blog/${p.id}`} className="flex items-center gap-4 p-3 hover:bg-mist/60 active:bg-mist sm:p-4">
            <span className="relative aspect-[16/10] w-20 shrink-0 overflow-hidden rounded-lg bg-soft sm:w-28">
              {p.coverImage && <Image src={p.coverImage} alt="" fill sizes="112px" className="object-cover" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-base font-medium">{p.title}</span>
              <span className="block text-sm text-muted">
                {p.published && p.publishedAt ? `Published ${formatDay(p.publishedAt)}` : `Draft · edited ${formatDay(p.updatedAt)}`}
              </span>
            </span>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                p.published ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-700"
              }`}
            >
              {p.published ? "Live" : "Draft"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
