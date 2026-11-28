import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VigiWatch",
  description: "CCTV infrastructure assurance and AMC operations platform.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
