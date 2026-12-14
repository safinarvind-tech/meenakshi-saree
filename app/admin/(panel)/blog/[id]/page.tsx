import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { PageHeader, TableSkeleton } from "@/components/admin/ui";
import { PostForm } from "@/components/admin/PostForm";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { deletePost, savePost } from "../actions";

export const metadata = { title: "Edit post" };

export default function EditPostPage({ params, searchParams }: PageProps<"/admin/blog/[id]">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <EditPost params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function EditPost({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const { id } = await params;
  const created = (await searchParams).created === "1";
  const post = await db.blogPost.findUnique({ where: { id } });
  if (!post) notFound();

  return (
    <>
      <PageHeader
        title={post.title}
        action={
          post.published ? (
            <Link href={`/blog/${post.slug}`} target="_blank" className="btn-outline">
              View on site <ExternalLink className="size-4" />
            </Link>
          ) : null
        }
      >
        <Link href="/admin/blog" className="hover:underline">← All posts</Link>
      </PageHeader>

      {created && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-800">
          <span>{post.published ? "Post published. Customers can read it now." : "Draft saved. Customers can't see it until you publish."}</span>
          <Link href="/admin/blog/new" className="btn-primary px-4 py-2 text-sm">
            Write another
          </Link>
        </div>
      )}

      <PostForm post={post} action={savePost.bind(null, post.id)} />

      <form action={deletePost.bind(null, post.id)} className="mt-4 mb-20 rounded-2xl border border-danger/30 bg-white p-5 sm:p-6 lg:mt-8 lg:mb-0">
        <h2 className="font-serif text-xl text-danger">Delete post</h2>
        <p className="mt-1 text-sm text-muted">The article and its cover photo are removed for good.</p>
        <ConfirmButton message="Delete this post? This cannot be undone." className="btn mt-4 border border-danger text-danger hover:bg-danger hover:text-white">
          Delete post
        </ConfirmButton>
      </form>
    </>
  );
}
