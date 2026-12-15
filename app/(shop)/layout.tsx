import { Suspense } from "react";
import { Header } from "@/components/shop/Header";
import { Footer } from "@/components/shop/Footer";
import { getMenuCategories } from "@/lib/catalog";
import { navLinks } from "@/lib/nav";

/** The menu's categories come from Admin → Categories. Until they load, the default menu shows. */
async function HeaderWithCategories() {
  const categories = await getMenuCategories().catch(() => undefined);
  return <Header links={navLinks(categories)} />;
}

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<Header />}>
        <HeaderWithCategories />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
