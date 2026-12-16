"use client";

import Link from "next/link";
import { useState } from "react";

export type TabInfo = { id: string; name: string; chips: { key: string; name: string; slug: string; total: number }[] };

/**
 * Tabs → sub-category chips → products (design handoff, page 05).
 * The product grids are rendered on the server and passed in as `panels`; this only switches which one shows.
 * The first tab and its first sub-category are selected on load, so products always show.
 */
export function CategoryTabs({ tabs, panels }: { tabs: TabInfo[]; panels: Record<string, React.ReactNode> }) {
  const [tabId, setTabId] = useState(tabs[0].id);
  const tab = tabs.find((t) => t.id === tabId) ?? tabs[0];
  const [chosen, setChosen] = useState<Record<string, string>>({});
  // Start on the first sub-category that has products, so products show whenever there are any
  const chip = tab.chips.find((c) => c.key === chosen[tab.id]) ?? tab.chips.find((c) => c.total > 0) ?? tab.chips[0];
  const showChips = tab.chips.length > 1 || tab.chips[0].key !== tab.id;

  return (
    <>
      <div role="tablist" aria-label="Categories" className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:gap-3 sm:px-0">
        {tabs.map((t) => {
          const active = t.id === tab.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTabId(t.id)}
              className={`h-[46px] shrink-0 cursor-pointer rounded-[8px] border px-5 text-[13px] font-medium tracking-[0.12em] whitespace-nowrap uppercase transition-colors sm:px-7 ${
                active ? "border-plum bg-plum text-white" : "border-line bg-white text-ink hover:bg-tint"
              }`}
            >
              {t.name}
            </button>
          );
        })}
      </div>

      {showChips && (
        <div className="mt-4 flex items-center gap-4 rounded-2xl border border-line bg-white p-3 sm:mt-5 sm:px-6 sm:py-4">
          <span className="hidden shrink-0 text-xs tracking-[0.2em] text-muted uppercase sm:block">{tab.name}</span>
          <div className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto sm:flex-wrap sm:gap-2.5">
            {tab.chips.map((c) => {
              const active = c.key === chip.key;
              return (
                <button
                  key={c.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setChosen((s) => ({ ...s, [tab.id]: c.key }))}
                  className={`h-9 shrink-0 cursor-pointer rounded-full border px-4 text-sm whitespace-nowrap transition-colors ${
                    active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-tint"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div key={chip.key} role="tabpanel" className="mt-6 motion-safe:animate-fade-in sm:mt-8">
        {panels[chip.key]}
        {chip.total > 0 && (
          <div className="mt-6 text-center sm:mt-8">
            <Link href={`/shop?category=${chip.slug}`} className="btn-outline">
              View all {chip.name.replace(/^All /, "")}
              {chip.total > 1 ? ` (${chip.total})` : ""}
            </Link>
          </div>
        )}
      </div>
    </>
  );
}
