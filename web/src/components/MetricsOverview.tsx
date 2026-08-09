'use client';

import React from 'react';
import { Activity, Clock, AlertTriangle, Layers, Database, ArrowUpRight } from 'lucide-react';

export const MetricsOverview: React.FC = () => {
  const cards = [
    {
      title: 'Total Throughput (RPS)',
      value: '14,280 req/s',
      trend: '+12.4% vs last hour',
      isPositive: true,
      icon: Activity,
      accentColor: 'from-cyan-500 to-blue-600',
      badge: 'Kafka Ingested',
    },
    {
      title: 'P95 Latency',
      value: '42.8 ms',
      trend: '-4.1ms improvement',
      isPositive: true,
      icon: Clock,
      accentColor: 'from-emerald-500 to-teal-600',
      badge: 'ClickHouse Query',
    },
    {
      title: '5xx Error Rate',
      value: '0.12 %',
      trend: '0.04% EWMA baseline',
      isPositive: true,
      icon: AlertTriangle,
      accentColor: 'from-amber-500 to-rose-600',
      badge: 'Anomaly Detector Normal',
    },
    {
      title: 'Monitored Microservices',
      value: '24 / 24 Online',
      trend: '100% Health Score',
      isPositive: true,
      icon: Layers,
      accentColor: 'from-indigo-500 to-purple-600',
      badge: 'OTLP Agents Active',
    },
    {
      title: 'ClickHouse Compression',
      value: '10.8x Ratio',
      trend: '89.2% Disk Saved',
      isPositive: true,
      icon: Database,
      accentColor: 'from-blue-500 to-indigo-600',
      badge: 'ZSTD Columnar',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map((c, i) => {
        const IconComponent = c.icon;
        return (
          <div key={i} className="glass-panel p-4 rounded-xl border border-slate-800/80 hover:border-slate-700/80 transition-all duration-300 group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-400">{c.title}</span>
              <div className={`p-2 rounded-lg bg-gradient-to-br ${c.accentColor} text-white shadow-md shadow-cyan-500/10 group-hover:scale-110 transition-transform`}>
                <IconComponent className="w-4 h-4" />
              </div>
            </div>

            <div className="text-xl font-bold text-slate-100 font-mono tracking-tight mb-1">
              {c.value}
            </div>

            <div className="flex items-center justify-between text-[11px] mt-2 pt-2 border-t border-slate-800/60">
              <span className="text-emerald-400 flex items-center gap-0.5">
                <ArrowUpRight className="w-3 h-3" /> {c.trend}
              </span>
              <span className="text-[10px] text-slate-400 px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                {c.badge}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
