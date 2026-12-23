import { requireAdmin } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";
import { MainTabs } from "@/components/MainTabs";
import SiteSwitcher from "@/components/SiteSwitcher";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <SiteSwitcher />
        </div>
        <MainTabs />
        <div className="topbar-account">
          <LogoutButton />
        </div>
      </header>
      <main className="content">{children}</main>
    </div>
  );
}
