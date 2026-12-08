"use client";

import type { ReactNode } from "react";
import { ClientOnly } from "@/components/shell/ClientOnly";
import { ClusterShell } from "@/cluster/Shell";

export function ClusterFrame({ children }: { children: ReactNode }) {
  return (
    <ClientOnly label="Opening the carbon workspace">
      <ClusterShell>{children}</ClusterShell>
    </ClientOnly>
  );
}
