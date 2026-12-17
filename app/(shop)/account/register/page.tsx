import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCustomer, safeNext } from "@/lib/customer-session";
import { RegisterForm } from "@/components/shop/AccountForms";
import { AccountCard } from "../AccountCard";

export const metadata: Metadata = { title: "Create an account", robots: { index: false } };

export default function RegisterPage({ searchParams }: PageProps<"/account/register">) {
  return (
    <AccountCard title="Create your account" text="Save your details for faster checkout and keep track of your orders.">
      <Suspense fallback={<div className="h-[480px] animate-pulse rounded-xl bg-mist" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AccountCard>
  );
}

async function Form({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);
  return <RegisterForm next={next} />;
}
