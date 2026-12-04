import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CivicConnect AI — Report. Resolve. Transform Your City.",
  description:
    "Citizens report civic issues with photos. AI identifies the issue type, records location, routes complaints to the right department, and tracks resolution.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
