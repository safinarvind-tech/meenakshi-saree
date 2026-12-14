"use client";

/** Shown only if the whole site layout fails. Kept plain so it cannot fail itself. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en-IN">
      <body style={{ fontFamily: "system-ui, sans-serif", display: "grid", placeItems: "center", minHeight: "100vh", margin: 0, textAlign: "center", color: "#241323" }}>
        <div>
          <h1>Something went wrong</h1>
          <p>Please try again in a moment.</p>
          <button onClick={() => retry()} style={{ padding: "12px 24px", background: "#3a1638", color: "#fff", border: 0, borderRadius: 6, cursor: "pointer" }}>
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
