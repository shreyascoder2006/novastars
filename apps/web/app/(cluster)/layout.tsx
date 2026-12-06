import type { ReactNode } from "react";
import { ClusterFrame } from "./frame";

// These workspaces read the shared factory store and render in the browser only, so
// their pages are not part of a static shell and are exempt from instant-navigation checks.
export const instant = false;

/** Carbon and cluster workspaces (from Induscope): one factory context, loaded once from the API. */
export default function ClusterLayout({ children }: { children: ReactNode }) {
  return <ClusterFrame>{children}</ClusterFrame>;
}
