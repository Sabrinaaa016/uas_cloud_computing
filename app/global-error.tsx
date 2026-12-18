"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id">
      <body style={{ fontFamily: "system-ui", padding: 48, background: "#1b1a18", color: "#ede8e1" }}>
        <h1>Aplikasi tidak dapat dimuat</h1>
        <p>Server penyimpanan sedang tidak dapat dihubungi. Coba lagi beberapa saat.</p>
        <button type="button" onClick={reset}>
          Coba lagi
        </button>
      </body>
    </html>
  );
}
