import type { ReactNode } from "react";

export const metadata = { title: "Contabilitate PFA" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ro">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: 24 }}>{children}</body>
    </html>
  );
}
