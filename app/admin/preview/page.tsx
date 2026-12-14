import { notFound } from "next/navigation";
import { PreviewFrame } from "@/components/VisualEditor/PreviewFrame";
import { authConfigured, isAdmin } from "@/lib/auth";
import { readSite } from "@/lib/contentStore";
import { contactConfigured } from "@/lib/mail";

export const dynamic = "force-dynamic";

export default async function PreviewPage() {
  const allowed = authConfigured() ? await isAdmin() : process.env.NODE_ENV === "development";
  if (!allowed) notFound();
  return <PreviewFrame initial={await readSite()} canSend={contactConfigured()} />;
}
