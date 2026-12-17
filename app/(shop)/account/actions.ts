"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { phone } from "@/lib/orders";
import { clearRateLimit, clientIp, rateLimit, TOO_MANY } from "@/lib/rate-limit";
import { createCustomerSession, destroyCustomerSession, requireCustomer, safeNext } from "@/lib/customer-session";

/** values: what the customer typed (not passwords), so the form keeps it after an error */
export type AccountState = { ok?: boolean; error?: string; errors?: Record<string, string>; message?: string; values?: Record<string, string> };

const typed = (fd: FormData, keys: string[]) => Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "").slice(0, 200)]));

const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 10);
const password = z.string().min(8, "Use at least 8 characters.").max(100, "That password is too long.");
const email = z.union([z.literal(""), z.email("Enter a valid email address.")]).transform((v) => v.toLowerCase() || null);

function fieldErrors(error: z.ZodError) {
  const errors: Record<string, string> = {};
  for (const issue of error.issues) errors[String(issue.path[0])] ??= issue.message;
  return errors;
}

const registerSchema = z
  .object({
    name: z.string().trim().min(2, "Enter your name.").max(80),
    phone,
    email: email.optional().default(""),
    password,
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "The two passwords don't match." });

export async function register(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const values = typed(fd, ["name", "phone", "email"]);
  if (!(await rateLimit(`register:${await clientIp()}`, 8, 3600)).ok) return { error: TOO_MANY, values };
  const parsed = registerSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  const d = parsed.data;

  const existing = await db.customer.findUnique({ where: { phone: d.phone }, select: { id: true, passwordHash: true } });
  if (existing?.passwordHash) return { errors: { phone: "An account with this number already exists. Please log in." }, values };

  const passwordHash = await bcrypt.hash(d.password, 10);
  const now = new Date();
  const data = { name: d.name, email: d.email, passwordHash, accountCreatedAt: now, passwordChangedAt: now, lastLoginAt: now };
  // A number that ordered before as a guest becomes an account; earlier guest orders stay private.
  const customer = existing
    ? await db.customer.update({ where: { id: existing.id }, data })
    : await db.customer.create({ data: { phone: d.phone, ...data } });

  await createCustomerSession(customer.id);
  redirect(safeNext(fd.get("next")));
}

export async function login(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const values = typed(fd, ["phone"]);
  const parsedPhone = phone.safeParse(String(fd.get("phone") ?? ""));
  const pass = String(fd.get("password") ?? "").slice(0, 100);
  const ip = await clientIp();
  const key = parsedPhone.success ? parsedPhone.data : "invalid";
  const [byPhone, byIp] = await Promise.all([rateLimit(`clogin:phone:${key}`, 6, 900), rateLimit(`clogin:ip:${ip}`, 25, 900)]);
  if (!byPhone.ok || !byIp.ok) return { error: "Too many attempts. Please wait 15 minutes and try again.", values };
  if (!parsedPhone.success) return { errors: { phone: "Enter your 10-digit mobile number." }, values };

  const c = await db.customer.findUnique({ where: { phone: parsedPhone.data } });
  // Always compare, so the response time doesn't reveal which numbers have accounts
  const ok = await bcrypt.compare(pass, c?.passwordHash ?? DUMMY_HASH);
  if (!c?.passwordHash || !ok) return { error: "Incorrect mobile number or password.", values };

  await clearRateLimit(`clogin:phone:${key}`);
  await db.customer.update({ where: { id: c.id }, data: { lastLoginAt: new Date() } });
  await createCustomerSession(c.id);
  redirect(safeNext(fd.get("next")));
}

export async function logout() {
  await destroyCustomerSession();
  redirect("/");
}

const profileSchema = z.object({ name: z.string().trim().min(2, "Enter your name.").max(80), email: email.optional().default("") });

export async function updateProfile(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const c = await requireCustomer();
  const values = typed(fd, ["name", "email"]);
  const parsed = profileSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values };
  await db.customer.update({ where: { id: c.id }, data: parsed.data });
  return { ok: true, message: "Saved.", values: { name: parsed.data.name, email: parsed.data.email ?? "" } };
}

const passwordSchema = z
  .object({ current: z.string().max(100), password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "The two passwords don't match." });

export async function changePassword(_prev: AccountState, fd: FormData): Promise<AccountState> {
  const c = await requireCustomer();
  if (!(await rateLimit(`cpass:${c.id}`, 6, 900)).ok) return { error: TOO_MANY };
  const parsed = passwordSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  if (!(await bcrypt.compare(parsed.data.current, c.passwordHash ?? DUMMY_HASH))) return { errors: { current: "Your current password is not right." } };
  await db.customer.update({
    where: { id: c.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.password, 10), passwordChangedAt: new Date() },
  });
  await createCustomerSession(c.id); // keep this device signed in; others are signed out
  return { ok: true, message: "Password changed." };
}
