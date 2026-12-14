import { connection } from "next/server";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { readingMinutes } from "@/lib/blog-format";

/** Cache tag for blog pages. Cleared by the admin blog actions (see refreshBlog). */
export const BLOG_TAG = "blog";

const listSelect = { id: true, slug: true, title: true, excerpt: true, coverImage: true, coverAlt: true, publishedAt: true, body: true } as const;

/** Published posts, newest first. */
export async function getPublishedPosts() {
  await connection();
  return cachedPosts();
}
async function cachedPosts() {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife("minutes");
  const posts = await db.blogPost.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
    take: 100,
    select: listSelect,
  });
  return posts.map(({ body, ...p }) => ({ ...p, minutes: readingMinutes(body) }));
}

export async function getPublishedPost(slug: string) {
  await connection();
  return cachedPost(slug);
}
async function cachedPost(slug: string) {
  "use cache";
  cacheTag(BLOG_TAG);
  cacheLife("minutes");
  const post = await db.blogPost.findFirst({ where: { slug, published: true } });
  return post ? { ...post, minutes: readingMinutes(post.body) } : null;
}

/** Other recent posts to show under an article. */
export async function getMorePosts(excludeId: string, limit = 3) {
  const posts = await getPublishedPosts();
  return posts.filter((p) => p.id !== excludeId).slice(0, limit);
}


const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" });
export const formatDay = (d: Date) => day.format(d);
