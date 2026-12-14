export const readingMinutes = (text: string) => Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / 200));

/**
 * Turns the owner's plain text into blocks. Kept deliberately simple so anyone can write it:
 *   blank line     → new paragraph
 *   ## Heading     → heading
 *   ### Heading    → smaller heading
 *   - item         → bullet point
 *   1. item        → numbered point
 *   > text         → highlighted note
 *   | a | b |      → table row (the first row is the header)
 */
export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "note"; text: string }
  | { type: "table"; head: string[]; rows: string[][] };

const cells = (line: string) =>
  line
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => c.trim());

export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  const lines = body.replace(/\r\n/g, "\n").split("\n").map((l) => l.trim());
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") });
    para = [];
  };

  for (const line of lines) {
    const last = blocks.at(-1);
    if (!line) {
      flush();
      blocks.push({ type: "p", text: "" }); // marks a break between lists, notes and tables
      continue;
    }
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^###\s+(.*)/))) {
      flush();
      blocks.push({ type: "h3", text: m[1] });
    } else if ((m = line.match(/^##?\s+(.*)/))) {
      flush();
      blocks.push({ type: "h2", text: m[1] });
    } else if ((m = line.match(/^[-*•]\s+(.*)/))) {
      flush();
      if (last?.type === "ul") last.items.push(m[1]);
      else blocks.push({ type: "ul", items: [m[1]] });
    } else if ((m = line.match(/^\d+[.)]\s+(.*)/))) {
      flush();
      if (last?.type === "ol") last.items.push(m[1]);
      else blocks.push({ type: "ol", items: [m[1]] });
    } else if ((m = line.match(/^>\s?(.*)/))) {
      flush();
      if (last?.type === "note") last.text += " " + m[1];
      else blocks.push({ type: "note", text: m[1] });
    } else if (line.startsWith("|")) {
      flush();
      const row = cells(line);
      if (row.every((c) => /^:?-{2,}:?$/.test(c))) continue; // |---|---| separator line
      if (last?.type === "table") last.rows.push(row);
      else blocks.push({ type: "table", head: row, rows: [] });
    } else {
      para.push(line);
    }
  }
  flush();
  return blocks.filter((b) => b.type !== "p" || b.text);
}
