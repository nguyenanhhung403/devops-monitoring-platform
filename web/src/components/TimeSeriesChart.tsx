'use client';

import React, { useState, useEffect } from 'react';
import { TrendingUp, RefreshCw } from 'lucide-react';

export const TimeSeriesChart: React.FC = () => {
  const [dataPoints, setDataPoints] = useState<number[]>([]);

  useEffect(() => {
    // Generate initial 20 historical data points
    const initial = Array.from({ length: 24 }, () => Math.floor(Math.random() * 40) + 120);
    setDataPoints(initial);

    const interval = setInterval(() => {
      setDataPoints((prev) => {
        const nextVal = Math.floor(Math.random() * 45) + 120;
        return [...prev.slice(1), nextVal];
      });
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const maxVal = Math.max(...dataPoints, 200);
  const minVal = Math.min(...dataPoints, 80);

  // Convert values into SVG path coordinates
  const svgWidth = 700;
  const svgHeight = 180;

  const points = dataPoints
    .map((val, index) => {
      const x = (index / (dataPoints.length - 1)) * svgWidth;
      const y = svgHeight - ((val - minVal) / (maxVal - minVal)) * (svgHeight - 30) - 15;
      return `${x},${y}`;
    })
    .join(' ');

  const areaPoints = `0,${svgHeight} ${points} ${svgWidth},${svgHeight}`;

  return (
    <div className="glass-panel p-5 rounded-2xl border border-slate-800/80">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-cyan-400" /> Cluster Ingestion Rate & Latency Histogram
          </h3>
          <p className="text-xs text-slate-400">Real-time Kafka stream intake (RPS) vs ClickHouse query execution latency</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 inline-block"></span> Throughput (RPS)
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block ml-2"></span> P95 Latency (ms)
          </div>
          <span className="text-[11px] text-cyan-400 bg-cyan-950/80 border border-cyan-800/60 px-2 py-1 rounded flex items-center gap-1">
            <RefreshCw className="w-3 h-3 animate-spin" /> Live 2s Window
          </span>
        </div>
      </div>

      <div className="relative w-full h-[200px] overflow-hidden rounded-xl bg-dark-900/90 p-2 border border-slate-800/60">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-full preserve-3d">
          <defs>
            <linearGradient id="cyanGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Background Grid Lines */}
          <line x1="0" y1="40" x2={svgWidth} y2="40" stroke="#1e293b" strokeDasharray="4" />
          <line x1="0" y1="90" x2={svgWidth} y2="90" stroke="#1e293b" strokeDasharray="4" />
          <line x1="0" y1="140" x2={svgWidth} y2="140" stroke="#1e293b" strokeDasharray="4" />

          {/* Area Fill */}
          <polygon points={areaPoints} fill="url(#cyanGradient)" />

          {/* Smooth Line Path */}
          <polyline
            fill="none"
            stroke="#06b6d4"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
        </svg>
      </div>
    </div>
  );
};
