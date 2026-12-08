import type { Metadata } from "next";
import { Suspense } from "react";
import { Barlow_Condensed, Geist, Geist_Mono, Mukta } from "next/font/google";
import "./globals.css";
import { TopRail } from "@/components/shell/TopRail";
import { StoreSync } from "@/components/shell/StoreSync";
import { CommandPalette } from "@/components/shell/CommandPalette";
import { AgentFeed } from "@/components/shell/AgentFeed";
import { Autopilot } from "@/components/demo/Autopilot";
import { DemoBar, SessionBoot } from "@/components/shell/RoleGate";
import { AskPanel } from "@/components/assistant/AskPanel";
import { Copilot } from "@/components/assistant/Copilot";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["devanagari", "latin"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  title: { default: "Noonshift · Clean power for industrial clusters", template: "%s · Noonshift" },
  description:
    "Smart-city carbon tracking, microgrid optimisation and plant intelligence for India's MSME clusters: city emissions maps, an LP battery dispatcher, Scope 1/2 ledgers, cluster CO₂ exchange and machine-level energy diagnosis.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${barlowCondensed.variable} ${geistMono.variable} ${mukta.variable} h-full`}
    >
      <body className="flex min-h-full flex-col">
        <StoreSync />
        {/* Path-aware chrome streams in on dynamic routes instead of blocking the page shell. */}
        <Suspense fallback={<div className="h-14 shrink-0 border-b border-white/[0.07] bg-[#08100d]/90" aria-hidden />}>
          <TopRail />
          <DemoBar />
        </Suspense>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        <Suspense fallback={null}>
          <CommandPalette />
          <AgentFeed />
          <Autopilot />
          <SessionBoot />
          <AskPanel />
          <Copilot />
        </Suspense>
      </body>
    </html>
  );
}
