"use client";

import type { ReactNode } from "react";
import { ClientOnly } from "@/components/shell/ClientOnly";
import { InduscopeShell } from "@/induscope/Shell";

export function ClusterFrame({ children }: { children: ReactNode }) {
  return (
    <ClientOnly label="Opening the carbon workspace">
      <InduscopeShell>{children}</InduscopeShell>
    </ClientOnly>
  );
}
