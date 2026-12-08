"use client";

// Noonshift pages touch the browser (Leaflet, localStorage, WebGL) at import time, so they load client-side only.
import dynamic from "next/dynamic";

const loading = () => null;

export const HotspotsView = dynamic(() => import("@/cluster/pages/FactoryPage"), { ssr: false, loading });
export const SimulateView = dynamic(() => import("@/cluster/pages/SimulatorPage"), { ssr: false, loading });
export const PlanView = dynamic(() => import("@/cluster/pages/ActionPlanPage"), { ssr: false, loading });
export const RegulatorView = dynamic(() => import("@/cluster/pages/RegulatorPage"), { ssr: false, loading });
export const PortfolioView = dynamic(() => import("@/cluster/pages/PortfolioPage"), { ssr: false, loading });
export const IntakeView = dynamic(() => import("@/cluster/pages/IntakePage"), { ssr: false, loading });
export const ExchangeView = dynamic(() => import("@/cluster/pages/Co2ExchangePage"), { ssr: false, loading });
export const DealView = dynamic(() => import("@/cluster/pages/Co2DealPage"), { ssr: false, loading });
export const ReportView = dynamic(() => import("@/cluster/pages/ReportPage"), { ssr: false, loading });
export const BrsrView = dynamic(() => import("@/cluster/pages/BrsrReportPage"), { ssr: false, loading });
export const ConsentView = dynamic(() => import("@/cluster/pages/ConsentLedgerPage"), { ssr: false, loading });
export const CarbonApiView = dynamic(() => import("@/cluster/pages/DeveloperApiPage"), { ssr: false, loading });
