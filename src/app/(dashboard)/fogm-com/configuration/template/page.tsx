import TemplateForm from "@/components/TemplateForm";
import { getFogmComConfirmationTemplate, getFogmComTemplate } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function FogmComConfigurationTemplatePage() {
  const [teamTemplate, confirmationTemplate] = await Promise.all([
    getFogmComTemplate(),
    getFogmComConfirmationTemplate(),
  ]);
  return (
    <TemplateForm
      teamTemplate={teamTemplate}
      confirmationTemplate={confirmationTemplate}
      templateEndpoint="/api/admin/fogm-com/template"
      site="fogm.com"
    />
  );
}
