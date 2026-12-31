import {
  BadgeCheck,
  Boxes,
  FileText,
  FolderTree,
  Globe,
  HelpCircle,
  ImageIcon,
  LayoutDashboard,
  LayoutList,
  LifeBuoy,
  MessageSquareQuote,
  Newspaper,
  Package,
  ShoppingCart,
  Store,
  Tag,
  Users,
} from "lucide-react";

export type MenuItem = { href: string; label: string; icon: typeof Package };

/** Admin menu, in the order of the change request of 18 Dec 2026. */
export const MAIN_MENU: MenuItem[] = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/stock", label: "Stock management", icon: Boxes },
];

/** Everything that changes what the website shows, grouped under "Website edit". */
export const WEBSITE_EDIT_MENU: MenuItem[] = [
  { href: "/admin/sections", label: "Homepage sections", icon: LayoutList },
  { href: "/admin/banners", label: "Banners", icon: ImageIcon },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/blog", label: "Blog", icon: Newspaper },
  { href: "/admin/pages", label: "Pages", icon: FileText },
  { href: "/admin/faqs", label: "FAQs", icon: HelpCircle },
  { href: "/admin/support", label: "Customer support", icon: LifeBuoy },
  { href: "/admin/stories", label: "Customer stories", icon: MessageSquareQuote },
  { href: "/admin/store", label: "Store details", icon: Store },
  { href: "/admin/product-badges", label: "Product badges", icon: BadgeCheck },
  { href: "/admin/seo", label: "SEO", icon: Globe },
  { href: "/admin/coupons", label: "Coupons", icon: Tag },
];

export const AFTER_MENU: MenuItem[] = [{ href: "/admin/customers", label: "Customers", icon: Users }];

export const isActive = (pathname: string | undefined, href: string) =>
  pathname != null && (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));
