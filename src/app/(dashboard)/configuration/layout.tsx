import { ConfigTabs } from "@/components/MainTabs";

export default function ConfigurationLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Configuration</h1>
          <p>Choose how new leads are announced, edit the email, and review delivery.</p>
        </div>
      </div>
      <div className="config-tabs">
        <ConfigTabs />
      </div>
      {children}
    </>
  );
}
