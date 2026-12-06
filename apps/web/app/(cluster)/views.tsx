"use client";

// Induscope pages touch the browser (Leaflet, localStorage, WebGL) at import time, so they load client-side only.
import dynamic from "next/dynamic";

const loading = () => null;

export const HotspotsView = dynamic(() => import("@/induscope/pages/FactoryPage"), { ssr: false, loading });
export const SimulateView = dynamic(() => import("@/induscope/pages/SimulatorPage"), { ssr: false, loading });
export const PlanView = dynamic(() => import("@/induscope/pages/ActionPlanPage"), { ssr: false, loading });
export const RegulatorView = dynamic(() => import("@/induscope/pages/RegulatorPage"), { ssr: false, loading });
export const PortfolioView = dynamic(() => import("@/induscope/pages/PortfolioPage"), { ssr: false, loading });
export const IntakeView = dynamic(() => import("@/induscope/pages/IntakePage"), { ssr: false, loading });
export const ExchangeView = dynamic(() => import("@/induscope/pages/Co2ExchangePage"), { ssr: false, loading });
export const DealView = dynamic(() => import("@/induscope/pages/Co2DealPage"), { ssr: false, loading });
export const ReportView = dynamic(() => import("@/induscope/pages/ReportPage"), { ssr: false, loading });
export const BrsrView = dynamic(() => import("@/induscope/pages/BrsrReportPage"), { ssr: false, loading });
export const ConsentView = dynamic(() => import("@/induscope/pages/ConsentLedgerPage"), { ssr: false, loading });
export const CarbonApiView = dynamic(() => import("@/induscope/pages/DeveloperApiPage"), { ssr: false, loading });
