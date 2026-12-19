import { NotFoundView } from "@/components/views/NotFoundView";
import { notFoundMetadata } from "@/lib/metadata";

// Built as a page, then moved to 404.html by scripts/postbuild.mjs, where the host serves it with a 404 status.
export const metadata = notFoundMetadata("en");

export default function Page() {
  return <NotFoundView lang="en" />;
}
