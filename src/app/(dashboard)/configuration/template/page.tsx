import TemplateForm from "@/components/TemplateForm";
import { getConfirmationTemplate, getTemplate } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function ConfigurationTemplatePage() {
  const [teamTemplate, confirmationTemplate] = await Promise.all([getTemplate(), getConfirmationTemplate()]);
  return <TemplateForm teamTemplate={teamTemplate} confirmationTemplate={confirmationTemplate} />;
}
