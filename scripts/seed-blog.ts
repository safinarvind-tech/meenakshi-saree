/**
 * Publishes the articles in scripts/blog-articles.ts. Articles that already exist (same web address)
 * are left alone, so this is safe to run again and never overwrites edits made in the admin.
 *
 *   npm run blog:seed              (local database)
 *   npm run blog:seed:production   (live database, reads .env.render)
 */
import "./load-env";
import { db } from "../lib/db";
import { ARTICLES } from "./blog-articles";

async function main() {
  const now = Date.now();
  for (const [i, a] of ARTICLES.entries()) {
    const exists = await db.blogPost.findUnique({ where: { slug: a.slug }, select: { id: true } });
    if (exists) {
      console.log(`- already there: ${a.title}`);
      continue;
    }
    // The first article in the list shows first on the blog (newest).
    await db.blogPost.create({ data: { ...a, published: true, publishedAt: new Date(now - i * 60_000) } });
    console.log(`✓ published: ${a.title}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
