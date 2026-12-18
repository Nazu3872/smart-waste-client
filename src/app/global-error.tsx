"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#F8F7F1", color: "#14231D" }}>
        <main
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "24px",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 22,
              background: "#0C2B22",
              color: "#C9F26B",
              display: "grid",
              placeItems: "center",
              fontSize: 30,
              fontWeight: 800,
            }}
          >
            !
          </div>
          <h1 style={{ marginTop: 24, fontSize: 28 }}>SmartWaste hit an unexpected error</h1>
          <p style={{ marginTop: 8, maxWidth: 440, color: "#62736B", lineHeight: 1.6 }}>
            The application could not finish loading. Please try again.
            {error.digest ? ` (Reference: ${error.digest})` : ""}
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: 24,
              padding: "12px 24px",
              borderRadius: 999,
              border: "none",
              background: "#0F6B46",
              color: "#fff",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
