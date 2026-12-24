import SettingsForm from "@/components/SettingsForm";
import { smtpConfigured, telegramConfigured } from "@/lib/config";
import { getSettings, getTelegramTemplate, getTemplate } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ConfigurationPage() {
  const [settings, template, telegramTemplate] = await Promise.all([
    getSettings(),
    getTemplate(),
    getTelegramTemplate(),
  ]);
  return (
    <SettingsForm
      settings={settings}
      smtpReady={smtpConfigured("fogm.ae")}
      telegramReady={telegramConfigured()}
      template={template}
      telegramTemplate={telegramTemplate}
    />
  );
}
