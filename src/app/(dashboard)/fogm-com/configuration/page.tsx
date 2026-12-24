import SettingsForm from "@/components/SettingsForm";
import { smtpConfigured, telegramConfigured } from "@/lib/config";
import { getFogmComSettings, getFogmComTelegramTemplate, getFogmComTemplate } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function FogmComConfigurationPage() {
  const [settings, template, telegramTemplate] = await Promise.all([
    getFogmComSettings(),
    getFogmComTemplate(),
    getFogmComTelegramTemplate(),
  ]);
  return (
    <SettingsForm
      settings={settings}
      smtpReady={smtpConfigured("fogm.com")}
      telegramReady={telegramConfigured()}
      template={template}
      telegramTemplate={telegramTemplate}
      settingsEndpoint="/api/admin/fogm-com/settings"
      telegramTemplateEndpoint="/api/admin/fogm-com/telegram-template"
      site="fogm.com"
    />
  );
}
