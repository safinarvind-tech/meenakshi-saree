"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { USUAL_SAREE_OPTIONS } from "@/lib/pricing";

export type CartItem = {
  key: string; // productId + size + options, so the same product in another size or with other options is a separate line
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  unitPrice: number; // paise, display only; the server recalculates at checkout
  size: string; // "XL", or "" when the product has no sizes
  blouse: string; // option id, "" when the product has no blouse choice
  addOns: string[]; // option ids
  /** The chosen size and options in words, e.g. "Size XL · Gift wrap" */
  optionText: string;
  quantity: number;
  maxQuantity: number;
};

type CartState = {
  items: CartItem[];
  add: (item: Omit<CartItem, "key">) => void;
  setQuantity: (key: string, quantity: number) => void;
  remove: (key: string) => void;
  clear: () => void;
};

export const itemKey = (productId: string, size: string, blouse: string, addOns: string[]) => [productId, size, blouse, ...[...addOns].sort()].join(":");

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      add: (item) =>
        set((state) => {
          const key = itemKey(item.productId, item.size, item.blouse, item.addOns);
          const existing = state.items.find((i) => i.key === key);
          if (existing) {
            return {
              items: state.items.map((i) => (i.key === key ? { ...i, quantity: Math.min(i.quantity + item.quantity, i.maxQuantity) } : i)),
            };
          }
          return { items: [...state.items, { ...item, key, quantity: Math.max(1, Math.min(item.quantity, item.maxQuantity)) }] };
        }),
      setQuantity: (key, quantity) =>
        set((state) => ({
          items: state.items.map((i) => (i.key === key ? { ...i, quantity: Math.max(1, Math.min(quantity, i.maxQuantity)) } : i)),
        })),
      remove: (key) => set((state) => ({ items: state.items.filter((i) => i.key !== key) })),
      clear: () => set({ items: [] }),
    }),
    {
      name: "sm-cart",
      version: 3,
      // Version 1 bags used fixed option names; spell them out so the bag still reads correctly.
      migrate: (persisted, version) => {
        const state = persisted as { items?: Partial<CartItem>[] };
        if (version < 2 && Array.isArray(state?.items)) {
          const all = [...USUAL_SAREE_OPTIONS.blouse, ...USUAL_SAREE_OPTIONS.addOns];
          const label = (id?: string) => all.find((o) => o.id === id)?.label;
          state.items = state.items.map((i) => ({
            ...i,
            optionText: [label(i.blouse), ...(i.addOns ?? []).map(label)].filter(Boolean).join(" · "),
          }));
        }
        // Version 3 added sizes; older bags have none
        if (version < 3 && Array.isArray(state?.items)) state.items = state.items.map((i) => ({ ...i, size: i.size ?? "" }));
        return state as CartState;
      },
    },
  ),
);

export const cartCount = (items: CartItem[]) => items.reduce((n, i) => n + i.quantity, 0);
export const cartSubtotal = (items: CartItem[]) => items.reduce((n, i) => n + i.unitPrice * i.quantity, 0);
