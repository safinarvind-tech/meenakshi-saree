import { Suspense } from "react";
import { Header } from "@/components/shop/Header";
import { Footer } from "@/components/shop/Footer";
import { getMenuCategories } from "@/lib/catalog";
import { getStoreInfo } from "@/lib/store";
import { navLinks } from "@/lib/nav";

/** The menu's categories come from Admin → Categories. Until they load, the default menu shows. */
async function HeaderWithCategories() {
  const categories = await getMenuCategories().catch(() => undefined);
  return <Header links={navLinks(categories)} />;
}

/** Footer lists the same categories as the menu, plus the address and links from Admin → Store details. */
async function FooterWithDetails() {
  const [categories, store] = await Promise.all([getMenuCategories().catch(() => undefined), getStoreInfo()]);
  return <Footer categories={categories} store={store} />;
}

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense fallback={<Header />}>
        <HeaderWithCategories />
      </Suspense>
      <main className="flex-1">{children}</main>
      <Suspense fallback={<Footer />}>
        <FooterWithDetails />
      </Suspense>
    </>
  );
}
