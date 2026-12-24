import SettingsForm from "@/components/SettingsForm";
import { smtpConfigured, telegramConfigured } from "@/lib/config";
import { getSettings, getTemplate } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ConfigurationPage() {
  const [settings, template] = await Promise.all([getSettings(), getTemplate()]);
  return (
    <SettingsForm
      settings={settings}
      smtpReady={smtpConfigured("fogm.ae")}
      telegramReady={telegramConfigured()}
      template={template}
    />
  );
}
