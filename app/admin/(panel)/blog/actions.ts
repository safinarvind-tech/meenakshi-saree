"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { slugify } from "@/lib/format";
import { deleteMedia, saveProductImage } from "@/lib/storage";
import { BLOG_TAG } from "@/lib/blog";
import { Prisma } from "@/generated/prisma/client";

export type PostFormState = { error?: string; errors?: Record<string, string>; saved?: boolean };

const postSchema = z.object({
  title: z.string().trim().min(3, "Enter a title.").max(150, "Please keep the title under 150 characters."),
  slug: z.string().trim().max(160).default(""),
  excerpt: z.string().trim().max(300, "Please keep the summary under 300 characters.").default(""),
  body: z.string().trim().min(20, "Write a little more before saving.").max(50000, "This post is too long."),
  seoTitle: z.string().trim().max(150).transform((v) => v || null),
  coverAlt: z.string().trim().max(200, "Please keep the photo description under 200 characters.").default(""),
});

function refreshBlog(slug?: string) {
  updateTag(BLOG_TAG);
  revalidatePath("/admin/blog");
  if (slug) revalidatePath(`/blog/${slug}`);
}

export async function savePost(postId: string | null, _prev: PostFormState, formData: FormData): Promise<PostFormState> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = postSchema.safeParse({
    title: formData.get("title"),
    slug: formData.get("slug") ?? "",
    excerpt: formData.get("excerpt") ?? "",
    body: formData.get("body"),
    seoTitle: formData.get("seoTitle") ?? "",
    coverAlt: formData.get("coverAlt") ?? "",
  });
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
    return { errors, error: "Please fix the highlighted fields." };
  }
  const d = parsed.data;
  const slug = slugify(d.slug || d.title);
  if (!slug) return { errors: { slug: "Use some English letters or numbers in the title or web address." } };

  const old = postId ? await db.blogPost.findUnique({ where: { id: postId } }) : null;
  if (postId && !old) return { error: "This post was deleted." };

  // "publish" button publishes; "draft" button hides; plain save keeps the current state.
  const intent = formData.get("intent");
  const published = intent === "publish" ? true : intent === "draft" ? false : (old?.published ?? false);
  const publishedAt = published ? (old?.publishedAt ?? new Date()) : (old?.publishedAt ?? null);

  const photo = formData.get("coverImage");
  const newCover = photo instanceof File && photo.size > 0 ? photo : null;
  const removeCover = formData.get("removeCover") === "on";

  let uploaded: string | null = null;
  let id = postId;
  try {
    if (newCover) uploaded = await saveProductImage(newCover);
    const coverImage = uploaded ?? (removeCover ? null : (old?.coverImage ?? null));
    const data = { ...d, slug, published, publishedAt, coverImage };
    if (old) await db.blogPost.update({ where: { id: old.id }, data });
    else id = (await db.blogPost.create({ data })).id;
    if (old?.coverImage && old.coverImage !== coverImage) await deleteMedia(old.coverImage);
  } catch (e) {
    if (uploaded) await deleteMedia(uploaded);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { errors: { slug: "Another post already uses this web address. Change the title or the web address." } };
    }
    if (e instanceof Error && /image/i.test(e.message)) return { error: e.message };
    console.error("savePost failed", e);
    return { error: "The post could not be saved. Please try again." };
  }

  refreshBlog(slug);
  if (old && old.slug !== slug) revalidatePath(`/blog/${old.slug}`);
  if (!postId) redirect(`/admin/blog/${id}?created=1`);
  return { saved: true };
}

export async function deletePost(postId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const post = await db.blogPost.findUnique({ where: { id: postId } });
  if (post) {
    await db.blogPost.delete({ where: { id: postId } });
    if (post.coverImage) await deleteMedia(post.coverImage);
    refreshBlog(post.slug);
  }
  redirect("/admin/blog");
}
