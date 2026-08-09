'use client';

import React, { useState } from 'react';
import { Navbar } from '@/components/Navbar';
import { MetricsOverview } from '@/components/MetricsOverview';
import { TimeSeriesChart } from '@/components/TimeSeriesChart';
import { LogExplorer } from '@/components/LogExplorer';
import { TraceFlamegraph } from '@/components/TraceFlamegraph';
import { AlertCenter } from '@/components/AlertCenter';
import { DashboardBuilder } from '@/components/DashboardBuilder';
import { Layers, ShieldCheck, Database, Zap } from 'lucide-react';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedService, setSelectedService] = useState('all');

  return (
    <div className="min-h-screen flex flex-col bg-[#070b12] text-slate-100">
      {/* Top Navbar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        selectedService={selectedService}
        setSelectedService={setSelectedService}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-6 space-y-6">
        {/* Top Header Banner */}
        <div className="glass-panel p-6 rounded-2xl border border-slate-800/80 glass-panel-glow bg-gradient-to-r from-slate-900/90 via-slate-900/60 to-dark-900">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-800/60 text-cyan-400 text-xs font-mono font-semibold">
                  Tenant: org_enterprise_demo
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-800/60 text-emerald-400 text-xs font-mono font-semibold">
                  Environment: Production (AWS us-east-1)
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-100 tracking-tight">
                Cluster Health & Distributed Telemetry Dashboard
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Monitoring 24 Kubernetes pod replicas across gRPC/HTTP OTLP Ingest Pipeline & ClickHouse Storage Engine
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-dark-900/90 border border-slate-800 text-center min-w-[110px]">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">Kafka Pipeline</span>
                <span className="text-xs font-bold text-emerald-400 flex items-center justify-center gap-1 mt-0.5">
                  <Zap className="w-3 h-3" /> 0ms Lag
                </span>
              </div>
              <div className="p-3 rounded-xl bg-dark-900/90 border border-slate-800 text-center min-w-[110px]">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider block font-semibold">ClickHouse Engine</span>
                <span className="text-xs font-bold text-cyan-400 flex items-center justify-center gap-1 mt-0.5">
                  <Database className="w-3 h-3" /> 10.8x Compressed
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Tab Views */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Top Metrics Cards */}
            <MetricsOverview />

            {/* Time-Series Chart */}
            <TimeSeriesChart />

            {/* Side-by-Side: Quick Traces & Active Alerts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TraceFlamegraph />
              <AlertCenter />
            </div>
          </div>
        )}

        {activeTab === 'logs' && (
          <div className="space-y-6">
            <LogExplorer />
          </div>
        )}

        {activeTab === 'traces' && (
          <div className="space-y-6">
            <TraceFlamegraph />
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="space-y-6">
            <AlertCenter />
          </div>
        )}

        {activeTab === 'builder' && (
          <div className="space-y-6">
            <DashboardBuilder />
          </div>
        )}
      </main>


      {/* Footer */}
      <footer className="border-t border-slate-800/80 py-4 px-6 text-center text-xs text-slate-500 bg-dark-900/80">
        <p>DevOps Monitoring & Distributed Tracing Platform (Micro-SaaS Datadog/Sentry Engine)</p>
      </footer>
    </div>
  );
}
