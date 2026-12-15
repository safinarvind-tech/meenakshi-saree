import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getPublishedPosts } from "@/lib/blog";
import { PostCard } from "@/components/shop/PostCard";

export const metadata: Metadata = {
  title: "Blog",
  description: "Saree care tips, draping guides and stories from the looms of Kanchipuram, from Sri Meenakshi Silk House.",
};

export default function BlogPage() {
  return (
    <div className="wrap mt-6 sm:mt-12">
      <header className="max-w-2xl">
        <p className="text-xs font-medium tracking-[0.2em] text-plum uppercase">From our family</p>
        <h1 className="h-display mt-2 text-4xl leading-tight sm:text-5xl">Stories &amp; saree guides</h1>
        <p className="mt-3 text-[17px] leading-relaxed text-muted">Care tips, draping ideas and stories from the weavers we have known since 1972.</p>
      </header>
      <Suspense fallback={<ListSkeleton />}>
        <Posts />
      </Suspense>
    </div>
  );
}

async function Posts() {
  const posts = await getPublishedPosts();
  if (posts.length === 0) {
    return (
      <div className="mt-10 rounded-2xl bg-white p-10 text-center">
        <p className="text-lg">Our first stories are on their way.</p>
        <Link href="/shop" className="btn-primary mt-5">Browse sarees</Link>
      </div>
    );
  }
  const [first, ...rest] = posts;
  return (
    <>
      <div className="mt-8 sm:mt-12">
        <PostCard post={first} large />
      </div>
      {rest.length > 0 && (
        <div className="mt-12 grid gap-x-6 gap-y-12 border-t border-line pt-12 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      )}
    </>
  );
}

function ListSkeleton() {
  return (
    <div className="mt-8 grid gap-6 sm:mt-12 lg:grid-cols-[1.3fr_1fr]">
      <div className="aspect-[3/2] animate-pulse rounded-2xl bg-soft" />
      <div className="space-y-3">
        <div className="h-10 w-3/4 animate-pulse rounded-2xl bg-soft" />
        <div className="h-24 animate-pulse rounded-2xl bg-soft" />
      </div>
    </div>
  );
}
