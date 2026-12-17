import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getCustomer, safeNext } from "@/lib/customer-session";
import { getStoreInfo, whatsappHref } from "@/lib/store";
import { LoginForm } from "@/components/shop/AccountForms";
import { AccountCard } from "../AccountCard";

export const metadata: Metadata = { title: "Log in", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/account/login">) {
  return (
    <AccountCard title="Welcome back" text="Log in with your mobile number to see your orders and check out faster.">
      <Suspense fallback={<div className="h-80 animate-pulse rounded-xl bg-mist" />}>
        <Form searchParams={searchParams} />
      </Suspense>
    </AccountCard>
  );
}

async function Form({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const next = safeNext((await searchParams).next);
  if (await getCustomer()) redirect(next);
  const store = await getStoreInfo();
  return <LoginForm next={next} whatsappUrl={whatsappHref(store.whatsapp, "Hi, I forgot my password for my account on your website.")} />;
}
