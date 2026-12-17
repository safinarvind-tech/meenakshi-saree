/** Centred card used by the log in and register pages. */
export function AccountCard({ title, text, children }: { title: string; text: string; children: React.ReactNode }) {
  return (
    <div className="wrap mt-8 mb-4 sm:mt-14">
      <div className="mx-auto max-w-md rounded-2xl bg-white p-6 shadow-[0_1px_3px_rgba(0,0,0,0.05)] sm:p-9">
        <h1 className="h-display text-3xl leading-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 mb-6 text-muted">{text}</p>
        {children}
      </div>
    </div>
  );
}
