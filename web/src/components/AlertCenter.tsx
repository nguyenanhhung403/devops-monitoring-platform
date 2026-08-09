'use client';

import React from 'react';
import { Bell, ShieldAlert, Send, CheckCircle2, AlertOctagon, TrendingUp } from 'lucide-react';

export const AlertCenter: React.FC = () => {
  const alerts = [
    {
      id: 'alt-001',
      ruleName: '5xx Error Rate Anomaly Spike',
      service: 'payment-gateway',
      severity: 'CRITICAL',
      algorithm: 'Z-Score (Z = +3.82 std dev)',
      currentVal: '8.50 %',
      baselineVal: '0.12 %',
      triggeredAt: '2 minutes ago',
      channels: ['Telegram Bot', 'Slack Webhook'],
      status: 'DISPATCHED',
    },
    {
      id: 'alt-002',
      ruleName: 'P95 Latency Degradation',
      service: 'order-service',
      severity: 'WARNING',
      algorithm: 'EWMA (2.4x moving average)',
      currentVal: '680 ms',
      baselineVal: '140 ms',
      triggeredAt: '12 minutes ago',
      channels: ['Slack Webhook', 'Email'],
      status: 'DISPATCHED',
    },
  ];

  return (
    <div className="glass-panel p-5 rounded-2xl border border-slate-800/80">
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <Bell className="w-4 h-4 text-cyan-400" /> Statistical Anomaly Detection & Alert Center
          </h3>
          <p className="text-xs text-slate-400">Evaluating ClickHouse Materialized Views every 30s using EWMA & Z-Score algorithms</p>
        </div>
        <span className="text-xs text-emerald-400 bg-emerald-950/80 border border-emerald-800/60 px-3 py-1 rounded-lg flex items-center gap-1.5 font-medium">
          <CheckCircle2 className="w-3.5 h-3.5" /> 2 Active Rules Healthy
        </span>
      </div>

      {/* Alerts Grid */}
      <div className="space-y-3">
        {alerts.map((alt) => (
          <div key={alt.id} className="p-4 rounded-xl bg-dark-900/90 border border-slate-800/80 hover:border-slate-700/80 transition-all">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                  alt.severity === 'CRITICAL' ? 'bg-rose-950 border border-rose-800 text-rose-400' : 'bg-amber-950 border border-amber-800 text-amber-400'
                }`}>
                  {alt.severity}
                </span>
                <h4 className="text-xs font-bold text-slate-200">{alt.ruleName}</h4>
                <span className="text-xs text-slate-400">on <strong className="text-cyan-400">{alt.service}</strong></span>
              </div>

              <span className="text-[11px] text-slate-500 font-mono">{alt.triggeredAt}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs bg-slate-950/60 p-3 rounded-lg border border-slate-800/50 mb-3">
              <div>
                <span className="text-slate-400 block text-[11px]">Detection Algorithm:</span>
                <span className="text-cyan-300 font-mono font-semibold">{alt.algorithm}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Current Value:</span>
                <span className="text-rose-400 font-mono font-bold">{alt.currentVal}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">Historical Baseline:</span>
                <span className="text-slate-300 font-mono">{alt.baselineVal}</span>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800/60">
              <div className="flex items-center gap-2 text-slate-400 text-[11px]">
                <Send className="w-3 h-3 text-slate-500" /> Notifications sent to:
                {alt.channels.map((ch, idx) => (
                  <span key={idx} className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px] border border-slate-700">
                    {ch}
                  </span>
                ))}
              </div>

              <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-mono">
                <CheckCircle2 className="w-3 h-3" /> Dispatched Async
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
