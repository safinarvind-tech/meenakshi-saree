"use server";

import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/session";

export type ResetState = { password?: string; error?: string };

// No look-alike letters (0/O, 1/l/I)
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** Gives a customer who forgot their password a new one-off password to share with them. */
export async function resetCustomerPassword(customerId: string): Promise<ResetState> {
  await requireAdmin(["OWNER", "MANAGER"]);
  const c = await db.customer.findUnique({ where: { id: customerId }, select: { passwordHash: true } });
  if (!c?.passwordHash) return { error: "This customer has no account." };
  const password = Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  await db.customer.update({
    where: { id: customerId },
    data: { passwordHash: await bcrypt.hash(password, 10), passwordChangedAt: new Date() },
  });
  revalidatePath("/admin/customers");
  return { password };
}
