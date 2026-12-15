import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin login", robots: { index: false } };

export default function AdminLoginPage() {
  return (
    <main className="admin-theme grid min-h-screen place-items-center bg-plum px-4">
      <div className="w-full max-w-sm">
      <div className="mb-6 flex justify-center"><Logo /></div>
      <div className="rounded-2xl bg-mist p-8">
        <h1 className="h-display text-3xl">Admin</h1>
        <LoginForm />
      </div>
      </div>
    </main>
  );
}
