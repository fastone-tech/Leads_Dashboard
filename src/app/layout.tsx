import type { Metadata } from "next";
import FloatingActions from "@/components/FloatingActions";
import "./globals.css";

export const metadata: Metadata = {
  title: "FOGM Inquiry Leads",
  description: "Admin dashboard for FOGM Open an Account submissions.",
  robots: { index: false, follow: false },
};

const themeScript = `(function(){try{var stored=localStorage.getItem("fogm-theme");var theme=stored==="light"||stored==="dark"?stored:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.setAttribute("data-theme",theme);document.documentElement.style.colorScheme=theme;}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
        <FloatingActions />
      </body>
    </html>
  );
}
