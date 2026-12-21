import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FOGM Inquiry Leads",
  description: "Admin dashboard for FOGM Open an Account submissions.",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
