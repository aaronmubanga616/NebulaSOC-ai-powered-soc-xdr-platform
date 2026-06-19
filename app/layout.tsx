import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "NebulaSOC",
  description: "AI Security Operations Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}


