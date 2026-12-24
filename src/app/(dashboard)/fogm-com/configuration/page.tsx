import SettingsForm from "@/components/SettingsForm";
import { smtpConfigured, telegramConfigured } from "@/lib/config";
import { getFogmComSettings, getFogmComTemplate } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function FogmComConfigurationPage() {
  const [settings, template] = await Promise.all([getFogmComSettings(), getFogmComTemplate()]);
  return (
    <SettingsForm
      settings={settings}
      smtpReady={smtpConfigured("fogm.com")}
      telegramReady={telegramConfigured()}
      template={template}
      settingsEndpoint="/api/admin/fogm-com/settings"
      site="fogm.com"
    />
  );
}
