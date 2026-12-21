import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getAdminSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const session = await getAdminSession().catch(() => null);
  if (session) redirect("/");

  return (
    <main className="login-page">
      <section className="card login-card">
        <h1>FOGM Inquiry Leads</h1>
        <p>Sign in with an administrator account to view submissions.</p>
        <LoginForm />
      </section>
    </main>
  );
}
