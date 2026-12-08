import FactoryTwin from "../components/twin/FactoryTwin";
import InterventionPicker from "../components/simulator/InterventionPicker";
import ImpactPanel from "../components/simulator/ImpactPanel";
import { useFactoryStore } from "../store/useFactoryStore";

export default function SimulatorPage() {
  const baseline = useFactoryStore((s) => s.baseline);
  const simulated = useFactoryStore((s) => s.simulation.factory);
  const count = useFactoryStore((s) => s.selectedInterventionIds.size);

  return (
    <main className="flex flex-1 flex-col gap-3 overflow-hidden px-4 py-6 md:px-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="ns-title">What-if simulator</h1>
          <p className="text-[12px] text-[color:var(--color-muted)]">
            Combine circular interventions and watch the plant respond — smoke thins, hotspots cool, KPIs recompute.
          </p>
        </div>
        <span className="rounded-full border border-[color:var(--color-border)] px-3 py-1 text-[11px] text-[color:var(--color-muted)]">
          {count === 0 ? "Baseline" : `Scenario · ${count} selected`}
        </span>
      </div>

        <div className="grid flex-1 grid-cols-1 gap-3 overflow-hidden lg:grid-cols-[330px_1fr_380px]">
          <div className="overflow-hidden">
            <InterventionPicker baseline={baseline} />
          </div>
          <div className="glass overflow-hidden rounded-xl">
            <FactoryTwin factory={simulated} />
          </div>
          <div className="overflow-hidden">
            <ImpactPanel baseline={baseline} />
          </div>
        </div>
    </main>
  );
}
