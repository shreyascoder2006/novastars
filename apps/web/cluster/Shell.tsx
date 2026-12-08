"use client";

import { useEffect, type ReactNode } from "react";
import clsx from "clsx";
import { ArrowClockwise, Buildings, Database, Translate, UserCircle } from "@phosphor-icons/react";
import { useFactoryStore } from "./store/useFactoryStore";
import { useTranslation } from "./store/useLanguageStore";
import { useRoleStore, type Role } from "./store/useRoleStore";
import { languageNames, type Language } from "./lib/i18n";
import UsageMeter from "./components/business/UsageMeter";
import JarvisAssistant from "./components/assistant/JarvisAssistant";

const ROLE_LABEL: Record<Role, string> = { sme: "SME owner", consultant: "Consultant", regulator: "Regulator" };

/** Factory context for the carbon and cluster workspaces: which factory, which persona, which language. */
function ContextBar() {
  const factory = useFactoryStore((s) => s.baseline);
  const factories = useFactoryStore((s) => s.factories);
  const setFactory = useFactoryStore((s) => s.setFactory);
  const { lang, setLanguage } = useTranslation();
  const role = useRoleStore((s) => s.role);
  const setRole = useRoleStore((s) => s.setRole);

  return (
    <div className="ns-noprint sticky top-0 z-[40] border-b border-white/[0.06] bg-[#0a100e]/85 backdrop-blur-xl">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5 md:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-aurora/10 text-aurora ring-1 ring-aurora/25">
            <Buildings size={16} weight="duotone" />
          </span>
          <label className="sr-only" htmlFor="ns-factory">Factory</label>
          <select
            id="ns-factory"
            value={factory.id}
            onChange={(e) => setFactory(e.target.value)}
            className="max-w-[260px] cursor-pointer truncate rounded-[10px] border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[13.5px] font-medium text-fg outline-none transition-colors hover:border-white/20 focus:border-aurora/60"
          >
            {factories.map((f) => (
              <option key={f.id} value={f.id} className="bg-[#0f1715]">
                {f.name}
              </option>
            ))}
          </select>
          <span className="hidden truncate text-[12px] text-fg-faint lg:inline">
            {factory.cluster} · {factory.sector}
          </span>
          <span
            className={clsx(
              "hidden items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.1em] sm:inline-flex",
              factory.dataSource === "synthetic" ? "border-solar/40 text-solar" : "border-aurora/40 text-aurora",
            )}
            title={factory.dataSource === "synthetic" ? "Generated factory record, see the synthetic data disclosure" : "Entered by the factory"}
          >
            <Database size={11} /> {factory.dataSource === "synthetic" ? "synthetic" : "self-reported"}
          </span>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <UsageMeter kind="report_generated" />
          <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.02] p-0.5" role="group" aria-label="Demo persona">
            <UserCircle size={15} className="ml-1.5 text-fg-faint" aria-hidden />
            {(["sme", "consultant", "regulator"] as Role[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                aria-pressed={role === r}
                className={clsx("h-7 rounded-full px-2.5 text-[11.5px] transition-colors", role === r ? "bg-paper text-ink" : "text-fg-dim hover:text-fg")}
                title="Demo persona (no real sign-in)"
              >
                {ROLE_LABEL[r]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.02] p-0.5" role="group" aria-label="Language">
            <Translate size={14} className="ml-1.5 text-fg-faint" aria-hidden />
            {(["en", "gu", "hi"] as Language[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLanguage(l)}
                aria-pressed={lang === l}
                title={languageNames[l].label}
                className={clsx("h-7 rounded-full px-2.5 text-[11.5px] transition-colors", lang === l ? "bg-aurora text-ink font-semibold" : "text-fg-dim hover:text-fg")}
              >
                {languageNames[l].native}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/** Loads the factories from the API once, then renders the carbon and cluster workspaces. */
export function InduscopeShell({ children }: { children: ReactNode }) {
  const hydrated = useFactoryStore((s) => s.hydrated);
  const loading = useFactoryStore((s) => s.loading);
  const loadError = useFactoryStore((s) => s.loadError);
  const load = useFactoryStore((s) => s.load);

  useEffect(() => {
    load();
  }, [load]);

  if (loadError) {
    return (
      <div className="ns-aurora grid min-h-[70vh] place-items-center p-6">
        <div className="ns-card max-w-md p-7 text-center">
          <div className="ns-kicker">Carbon service offline</div>
          <h1 className="mt-2 text-[22px] font-semibold tracking-[-0.02em] text-fg">The Noonshift API is not answering</h1>
          <p className="mt-2 text-[13.5px] text-fg-dim">{loadError}</p>
          <p className="mt-3 font-mono text-[12px] text-fg-faint">Start it from the repository root: npm run dev:api</p>
          <button
            type="button"
            onClick={() => {
              useFactoryStore.setState({ hydrated: false, loadError: null });
              load();
            }}
            className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-paper px-4 text-[13px] font-medium text-ink hover:bg-white"
          >
            <ArrowClockwise size={14} /> Retry
          </button>
        </div>
      </div>
    );
  }

  if (!hydrated || loading) {
    return (
      <div className="ns-aurora grid min-h-[70vh] place-items-center">
        <div className="flex items-center gap-3 font-mono text-[12px] uppercase tracking-[0.14em] text-fg-faint">
          <span className="ns-pulse h-2 w-2 rounded-full bg-aurora" /> Loading 120 factories from the carbon service
        </div>
      </div>
    );
  }

  return (
    <div className="ns-aurora flex min-h-0 flex-1 flex-col">
      <ContextBar />
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      <JarvisAssistant />
    </div>
  );
}
