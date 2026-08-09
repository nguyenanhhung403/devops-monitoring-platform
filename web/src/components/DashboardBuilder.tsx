'use client';

import React, { useState } from 'react';
import { Plus, Trash2, Database, LayoutGrid, Code, Play, RefreshCw, BarChart2, TrendingUp, PieChart, Hash } from 'lucide-react';

interface CustomWidget {
  id: string;
  title: string;
  chartType: 'LINE' | 'BAR' | 'COUNTER' | 'GAUGE';
  sqlQuery: string;
  value: string;
  unit: string;
}

export const DashboardBuilder: React.FC = () => {
  const [widgets, setWidgets] = useState<CustomWidget[]>([
    {
      id: 'w-1',
      title: 'Database Connections Pool (ClickHouse Query)',
      chartType: 'COUNTER',
      sqlQuery: 'SELECT count() FROM telemetry_metrics WHERE metric_name = "db.connections"',
      value: '142 active',
      unit: 'connections',
    },
    {
      id: 'w-2',
      title: 'HTTP 5xx Error Rate by Service (1-Min Window)',
      chartType: 'BAR',
      sqlQuery: 'SELECT service_name, count() FROM telemetry_spans WHERE status_code = "ERROR" GROUP BY service_name',
      value: '8.4%',
      unit: 'error rate',
    },
  ]);

  const [newTitle, setNewTitle] = useState('');
  const [newQuery, setNewQuery] = useState('SELECT count() FROM telemetry_logs WHERE severity_text = "ERROR"');
  const [newChartType, setNewChartType] = useState<'LINE' | 'BAR' | 'COUNTER' | 'GAUGE'>('LINE');

  const addWidget = () => {
    if (!newTitle.trim()) return;

    const newW: CustomWidget = {
      id: Math.random().toString(36).substring(7),
      title: newTitle,
      chartType: newChartType,
      sqlQuery: newQuery,
      value: '42.0',
      unit: 'req/s',
    };

    setWidgets([...widgets, newW]);
    setNewTitle('');
  };

  const removeWidget = (id: string) => {
    setWidgets(widgets.filter((w) => w.id !== id));
  };

  return (
    <div className="glass-panel p-5 rounded-2xl border border-slate-800/80 space-y-6">
      {/* Header Bar */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <LayoutGrid className="w-4 h-4 text-cyan-400" /> Grafana-Like Custom Dashboard Builder
          </h3>
          <p className="text-xs text-slate-400">Write custom ClickHouse SQL queries to build dynamic multi-panel observability dashboards</p>
        </div>
        <span className="text-xs text-cyan-400 bg-cyan-950/80 border border-cyan-800/60 px-3 py-1 rounded-lg font-mono">
          {widgets.length} Dynamic Panels Configured
        </span>
      </div>

      {/* Add New Panel Form */}
      <div className="p-4 rounded-xl bg-dark-900/90 border border-slate-800/80 space-y-3">
        <h4 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
          <Plus className="w-3.5 h-3.5 text-cyan-400" /> Add Custom Metric Panel
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <input
            type="text"
            placeholder="Panel Title (e.g. Memory Usage by Pod)"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            className="bg-slate-950 text-xs text-slate-200 px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-cyan-500"
          />

          <select
            value={newChartType}
            onChange={(e) => setNewChartType(e.target.value as any)}
            className="bg-slate-950 text-xs text-slate-200 px-3 py-2 rounded-lg border border-slate-800 focus:outline-none focus:border-cyan-500 cursor-pointer"
          >
            <option value="LINE">Line Chart (Time-Series)</option>
            <option value="BAR">Bar Chart (Histogram)</option>
            <option value="COUNTER">Single Stat Counter</option>
            <option value="GAUGE">Gauge Meter</option>
          </select>

          <button
            onClick={addWidget}
            className="bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 text-xs font-bold px-4 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-md shadow-cyan-500/20"
          >
            <Plus className="w-4 h-4" /> Run SQL & Create Panel
          </button>
        </div>

        {/* SQL Query Input */}
        <div className="space-y-1">
          <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
            <Code className="w-3 h-3 text-cyan-400" /> ClickHouse SQL Query Editor:
          </span>
          <textarea
            rows={2}
            value={newQuery}
            onChange={(e) => setNewQuery(e.target.value)}
            className="w-full bg-slate-950 text-xs text-emerald-400 font-mono p-2.5 rounded-lg border border-slate-800 focus:outline-none focus:border-cyan-500"
          />
        </div>
      </div>

      {/* Panels Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {widgets.map((w) => (
          <div key={w.id} className="p-4 rounded-xl bg-dark-900/90 border border-slate-800/80 hover:border-slate-700/80 transition-all space-y-3">
            <div className="flex items-center justify-between">
              <h5 className="text-xs font-bold text-slate-200 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-cyan-400" /> {w.title}
              </h5>
              <button
                onClick={() => removeWidget(w.id)}
                className="text-slate-500 hover:text-rose-400 transition-colors p-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Simulated Live Query Result Output */}
            <div className="p-3 rounded-lg bg-slate-950/80 border border-slate-800/60 font-mono">
              <span className="text-[10px] text-slate-500 block mb-1">ClickHouse Executed SQL:</span>
              <code className="text-[11px] text-cyan-400/90 block truncate mb-2">{w.sqlQuery}</code>

              <div className="flex items-baseline justify-between pt-2 border-t border-slate-800/60">
                <span className="text-2xl font-bold text-slate-100">{w.value}</span>
                <span className="text-xs text-emerald-400 flex items-center gap-1 font-sans">
                  <RefreshCw className="w-3 h-3 animate-spin" /> Live 5s SQL polling
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
