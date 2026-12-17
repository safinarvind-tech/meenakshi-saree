import Link from "next/link";
import { parseBody, type Block } from "@/lib/blog-format";

/** [link text](/page) or [link text](https://…) inside a line. Nothing else is turned into HTML. */
const LINK = /\[([^\]\n]{1,120})\]\((\/[^\s)]*|https:\/\/[^\s)]+)\)/g;

export function Inline({ text }: { text: string }) {
  const out: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const i = m.index ?? 0;
    if (i > last) out.push(text.slice(last, i));
    const [, label, href] = m;
    out.push(
      href.startsWith("/") && !href.startsWith("//") ? (
        <Link key={i} href={href} className="text-plum underline underline-offset-4">
          {label}
        </Link>
      ) : (
        <a key={i} href={href} target="_blank" rel="noopener noreferrer" className="text-plum underline underline-offset-4">
          {label}
        </a>
      ),
    );
    last = i + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** Shows a blog post's text. Used on the blog page and in the admin preview. Text only, never HTML. */
export function BlogBody({ body }: { body: string }) {
  return (
    <div className="space-y-5 text-[17px] leading-[1.75] text-ink/90">
      {parseBody(body).map((b, i) => (
        <BlockView key={i} block={b} />
      ))}
    </div>
  );
}

function BlockView({ block: b }: { block: Block }) {
  switch (b.type) {
    case "h2":
      return <h2 className="h-display pt-5 text-2xl leading-snug text-ink sm:text-[28px]">{b.text}</h2>;
    case "h3":
      return <h3 className="pt-2 text-lg font-semibold text-ink">{b.text}</h3>;
    case "ul":
      return (
        <ul className="ml-5 list-disc space-y-2 marker:text-gold">
          {b.items.map((item, j) => (
            <li key={j}>
              <Inline text={item} />
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className="ml-5 list-decimal space-y-2 marker:text-gold">
          {b.items.map((item, j) => (
            <li key={j}>
              <Inline text={item} />
            </li>
          ))}
        </ol>
      );
    case "note":
      return (
        <p className="border-l-4 border-gold bg-gold-light/20 px-5 py-4 text-ink">
          <Inline text={b.text} />
        </p>
      );
    case "table":
      return <Table head={b.head} rows={b.rows} />;
    default:
      return (
        <p>
          <Inline text={b.text} />
        </p>
      );
  }
}

/** Real table on wider screens; on phones each row becomes a small card so nothing is squeezed. */
function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <>
      <div className="hidden overflow-hidden rounded-xl border border-line sm:block">
        <table className="w-full text-left text-[15px] leading-relaxed">
          <thead className="bg-plum text-white">
            <tr>
              {head.map((h, i) => (
                <th key={i} className="px-4 py-3 font-medium">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r, i) => (
              <tr key={i} className="odd:bg-white even:bg-mist align-top">
                {head.map((_, j) => (
                  <td key={j} className={`px-4 py-3 ${j === 0 ? "font-medium text-ink" : ""}`}>
                    {r[j]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-3 sm:hidden">
        {rows.map((r, i) => (
          <div key={i} className="rounded-xl border border-line bg-white p-4 text-[15px]">
            <p className="font-semibold text-ink">{r[0]}</p>
            {head.slice(1).map((h, j) => (
              <p key={j} className="mt-1.5">
                <span className="text-muted">{h}: </span>
                {r[j + 1]}
              </p>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}
