import Image from "next/image";
import Link from "next/link";
import { formatDay } from "@/lib/blog";

export type PostCardData = {
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string | null;
  coverAlt?: string;
  publishedAt: Date | null;
  minutes: number;
};

export function PostCard({ post, large = false }: { post: PostCardData; large?: boolean }) {
  return (
    <Link href={`/blog/${post.slug}`} className={`group block ${large ? "lg:grid lg:grid-cols-[1.3fr_1fr] lg:items-center lg:gap-10" : ""}`}>
      <div className="relative aspect-[3/2] overflow-hidden rounded-2xl bg-soft">
        {post.coverImage ? (
          <Image
            src={post.coverImage}
            alt={post.coverAlt ?? ""}
            fill
            sizes={large ? "(min-width: 1024px) 700px, 100vw" : "(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw"}
            className="object-cover object-[50%_20%] transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="grid h-full place-items-center bg-plum text-gold-light">
            <span className="h-display px-6 text-center text-2xl">{post.title}</span>
          </div>
        )}
      </div>
      <div className={large ? "mt-4 lg:mt-0" : "mt-4"}>
        <p className="text-sm text-muted">
          {post.publishedAt && formatDay(post.publishedAt)} · {post.minutes} min read
        </p>
        <h2 className={`h-display mt-1.5 leading-snug group-hover:underline group-hover:underline-offset-4 ${large ? "text-3xl sm:text-4xl" : "text-2xl"}`}>
          {post.title}
        </h2>
        {post.excerpt && <p className={`mt-2 text-ink/80 ${large ? "text-[17px] leading-relaxed" : "line-clamp-3"}`}>{post.excerpt}</p>}
        <span className="mt-3 inline-block text-base text-plum underline underline-offset-4">Read more</span>
      </div>
    </Link>
  );
}
