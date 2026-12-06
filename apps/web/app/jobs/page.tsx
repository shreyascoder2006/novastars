import { ClientOnly } from "@/components/shell/ClientOnly";
import { JobsWorkspace } from "@/components/jobs/JobsWorkspace";

export const metadata = { title: "Jobs" };

export default function Page() {
  return (
    <ClientOnly>
      <JobsWorkspace />
    </ClientOnly>
  );
}
