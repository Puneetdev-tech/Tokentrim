import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TokenTrim",
  description: "LLM cost optimization calculator and report generator.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
