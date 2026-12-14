export type Inquiry = { name: string; email: string; projectType: string; description: string };
export type InquiryErrors = Partial<Record<keyof Inquiry, string>>;

export const LIMITS = { name: 100, email: 200, projectType: 60, description: 5000 } as const;
const EMAIL = /^[^\s@<>"]+@[^\s@<>".]+(\.[^\s@<>".]+)+$/;

/** Shared by the form and the API so both apply the same rules. */
export function validateInquiry(v: Inquiry): InquiryErrors {
  const e: InquiryErrors = {};
  if (!v.name.trim()) e.name = "Enter your full name.";
  else if (v.name.length > LIMITS.name) e.name = `Keep your name under ${LIMITS.name} characters.`;
  if (!v.email.trim()) e.email = "Enter your email address.";
  else if (v.email.length > LIMITS.email || !EMAIL.test(v.email.trim())) e.email = "Enter a valid email address, such as name@example.com.";
  if (!v.projectType.trim() || v.projectType.length > LIMITS.projectType) e.projectType = "Choose a project type.";
  if (v.description.trim().length < 10) e.description = "Describe your project in at least 10 characters.";
  else if (v.description.length > LIMITS.description) e.description = `Keep the description under ${LIMITS.description} characters.`;
  return e;
}

export function formatInquiry(v: Inquiry, studio = "TUGZ Studio"): string {
  return [
    `PROJECT INQUIRY FOR ${studio.toUpperCase()}`, "",
    `Name: ${v.name.trim()}`, `Email: ${v.email.trim()}`, `Project type: ${v.projectType.trim()}`, "",
    "Project description:", v.description.trim(),
  ].join("\n");
}
