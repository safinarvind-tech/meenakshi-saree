import { BlogBody } from "@/components/BlogBody";
import { getSupportPage, type SupportKey } from "@/lib/pages";

/** A customer support page whose text is edited in Admin → Customer support. `top` is shown above the text. */
export async function SupportPage({ page, top }: { page: SupportKey; top?: React.ReactNode }) {
  const c = await getSupportPage(page);
  return (
    <article className="mx-auto mt-6 max-w-3xl px-3 sm:mt-12 sm:px-4">
      <h1 className="h-display text-3xl leading-tight sm:text-5xl">{c.title}</h1>
      {c.intro && <p className="mt-4 text-[17px] leading-relaxed text-muted sm:mt-5 sm:text-lg">{c.intro}</p>}
      <div className="mt-6 rounded-2xl bg-white p-5 sm:mt-10 sm:p-10 [&>div>h2:first-child]:pt-0">
        {top}
        {c.body && <BlogBody body={c.body} />}
      </div>
    </article>
  );
}

export function SupportSkeleton() {
  return <div className="mx-auto mt-12 h-96 max-w-3xl animate-pulse rounded-2xl bg-white" />;
}
