import { ConfigTabs } from "@/components/MainTabs";

export default function FogmComConfigurationLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="page-head">
        <div>
          <h1>Configuration</h1>
          <p>Choose how new fogm.com inquiries are announced, edit the email, and review delivery.</p>
        </div>
      </div>
      <div className="config-tabs">
        <ConfigTabs />
      </div>
      {children}
    </>
  );
}
