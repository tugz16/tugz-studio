import Link from "next/link";
import { Editor } from "@/components/VisualEditor/Editor";
import { LoginForm } from "@/components/VisualEditor/LoginForm";
import { authConfigured, isAdmin } from "@/lib/auth";
import { readSite, storeKind } from "@/lib/contentStore";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (authConfigured()) {
    if (!(await isAdmin())) return <LoginForm />;
    return <Editor published={await readSite()} signedIn canPublish={storeKind() !== "none"} />;
  }
  // Without credentials the editor opens only on a developer's machine, and only for local drafts.
  if (process.env.NODE_ENV === "development") return <Editor published={await readSite()} signedIn={false} canPublish={false} />;
  return (
    <main className="container-site grid min-h-dvh place-content-center gap-4">
      <h1 className="headline text-4xl">Admin is not set up</h1>
      <p className="body-text max-w-[52ch]">Run <code className="text-text">npm run admin:setup</code>, add the two values it prints to your hosting provider’s environment variables, then redeploy.</p>
      <p><Link className="btn btn-quiet mt-4" href="/">Back to the website</Link></p>
    </main>
  );
}
