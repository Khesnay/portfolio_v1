import { HomeView } from "@/components/views/HomeView";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata("home", "/", "en");

export default function Page() {
  return <HomeView lang="en" />;
}
