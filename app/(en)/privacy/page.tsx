import { PrivacyView } from "@/components/views/PrivacyView";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("privacy", "/privacy", "en");

export default function Page() {
  return <PrivacyView lang="en" />;
}
