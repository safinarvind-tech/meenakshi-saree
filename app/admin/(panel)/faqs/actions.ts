"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { refreshCatalog } from "@/lib/catalog-cache";

type State = { ok?: boolean; error?: string };

const schema = z
  .object({
    question: z.string().trim().min(5, "Enter the question.").max(200, "Please keep the question under 200 characters."),
    answer: z.string().trim().min(5, "Enter the answer.").max(2000, "Please keep the answer under 2,000 characters."),
    linkLabel: z.string().trim().max(60).default(""),
    // A page on this site, or an https link (never javascript: or //other-site)
    linkHref: z
      .string()
      .trim()
      .max(300)
      .default("")
      .refine((v) => v === "" || /^(\/(?![/\\])|https:\/\/)\S*$/.test(v), "The link must start with / (a page on this site) or https://"),
  })
  .refine((d) => !d.linkLabel === !d.linkHref, { message: "Fill in both the link text and the link, or leave both empty." });

function changed() {
  refreshCatalog();
  revalidatePath("/admin/faqs");
}

export async function saveFaq(faqId: string | null, _prev: State, formData: FormData): Promise<State> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (faqId) {
    await db.faq.update({ where: { id: faqId }, data: parsed.data });
  } else {
    const last = await db.faq.findFirst({ orderBy: { sortOrder: "desc" }, select: { sortOrder: true } });
    await db.faq.create({ data: { ...parsed.data, sortOrder: (last?.sortOrder ?? -1) + 1 } });
  }
  changed();
  return { ok: true };
}

export async function toggleFaq(faqId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  const f = await db.faq.findUnique({ where: { id: faqId }, select: { visible: true } });
  if (!f) return;
  await db.faq.update({ where: { id: faqId }, data: { visible: !f.visible } });
  changed();
}

export async function moveFaq(faqId: string, direction: "up" | "down") {
  await requireAdmin(["OWNER", "MANAGER"]);
  const all = await db.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const i = all.findIndex((f) => f.id === faqId);
  const j = direction === "up" ? i - 1 : i + 1;
  if (i < 0 || j < 0 || j >= all.length) return;
  [all[i], all[j]] = [all[j], all[i]];
  await db.$transaction(all.map((f, sortOrder) => db.faq.update({ where: { id: f.id }, data: { sortOrder } })));
  changed();
}

export async function deleteFaq(faqId: string) {
  await requireAdmin(["OWNER", "MANAGER"]);
  await db.faq.deleteMany({ where: { id: faqId } });
  changed();
}
