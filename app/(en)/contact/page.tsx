import { ContactView } from "@/components/views/ContactView";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("contact", "/contact", "en");

export default function Page() {
  return <ContactView lang="en" />;
}
