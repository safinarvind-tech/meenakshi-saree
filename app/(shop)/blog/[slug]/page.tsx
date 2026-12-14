import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatDay, getMorePosts, getPublishedPost } from "@/lib/blog";
import { BlogBody } from "@/components/BlogBody";
import { PostCard } from "@/components/shop/PostCard";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Post not found" };
  const description = post.excerpt || post.body.slice(0, 160);
  return {
    // A Google title written by the shop is used exactly as written.
    title: post.seoTitle ? { absolute: post.seoTitle } : post.title,
    description,
    openGraph: { type: "article", title: post.title, description, images: post.coverImage ? [post.coverImage] : [] },
  };
}

export default function PostPage({ params }: PageProps<"/blog/[slug]">) {
  return (
    <Suspense fallback={<PostSkeleton />}>
      <Post params={params} />
    </Suspense>
  );
}

async function Post({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt || undefined,
    image: post.coverImage ? [post.coverImage] : undefined,
    datePublished: post.publishedAt?.toISOString(),
    dateModified: post.updatedAt.toISOString(),
    author: { "@type": "Organization", name: "Sri Meenakshi Silk House" },
  };

  return (
    <>
      <article className="mx-auto mt-4 max-w-3xl px-4 sm:mt-10">
        <nav className="text-sm text-muted" aria-label="Breadcrumb">
          <Link href="/blog" className="inline-block py-2.5 hover:text-ink">
            ← All stories
          </Link>
        </nav>
        <p className="mt-2 text-sm text-muted">
          {post.publishedAt && formatDay(post.publishedAt)} · {post.minutes} min read
        </p>
        <h1 className="h-display mt-2 text-[34px] leading-tight sm:text-5xl">{post.title}</h1>
        {post.excerpt && <p className="mt-4 text-lg leading-relaxed text-muted">{post.excerpt}</p>}

        {post.coverImage && (
          <div className="relative mt-6 aspect-[3/2] overflow-hidden rounded-2xl bg-soft sm:mt-8">
            <Image src={post.coverImage} alt={post.coverAlt} fill priority sizes="(min-width: 768px) 720px, 100vw" className="object-cover object-[50%_20%]" />
          </div>
        )}

        <div className="mt-8 sm:mt-10">
          <BlogBody body={post.body} />
        </div>

        <div className="mt-12 flex flex-col items-start gap-4 rounded-2xl bg-plum p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div>
            <p className="h-display text-2xl text-white!">Find a saree you&apos;ll keep for years</p>
            <p className="mt-1 text-white/80">Handwoven silks, sourced directly from weaver families.</p>
          </div>
          <Link href="/shop" className="btn-gold shrink-0">
            Shop sarees
          </Link>
        </div>
      </article>

      <Suspense>
        <MorePosts excludeId={post.id} />
      </Suspense>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </>
  );
}

async function MorePosts({ excludeId }: { excludeId: string }) {
  const posts = await getMorePosts(excludeId);
  if (posts.length === 0) return null;
  return (
    <section className="wrap mt-16 sm:mt-24">
      <h2 className="h-display mb-6 text-3xl sm:mb-8 sm:text-4xl">More stories</h2>
      <div className="grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p) => (
          <PostCard key={p.id} post={p} />
        ))}
      </div>
    </section>
  );
}

function PostSkeleton() {
  return (
    <div className="mx-auto mt-10 max-w-3xl space-y-4 px-4">
      <div className="h-12 w-3/4 animate-pulse rounded-2xl bg-soft" />
      <div className="aspect-[3/2] animate-pulse rounded-2xl bg-soft" />
      <div className="h-48 animate-pulse rounded-2xl bg-soft" />
    </div>
  );
}
