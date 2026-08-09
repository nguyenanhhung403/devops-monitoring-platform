'use client';

import React, { useState } from 'react';
import { GitCommit, Clock, CheckCircle, AlertCircle, ArrowRight, CornerDownRight } from 'lucide-react';

interface SpanNode {
  id: string;
  name: string;
  service: string;
  kind: 'SERVER' | 'CLIENT' | 'PRODUCER' | 'CONSUMER' | 'INTERNAL';
  durationMs: number;
  offsetPercent: number;
  widthPercent: number;
  status: 'OK' | 'ERROR';
  attributes: Record<string, string>;
  children?: SpanNode[];
}

export const TraceFlamegraph: React.FC = () => {
  const [selectedSpan, setSelectedSpan] = useState<SpanNode | null>(null);

  const sampleTrace: SpanNode = {
    id: 'span-001',
    name: 'POST /api/v1/orders/checkout',
    service: 'order-service',
    kind: 'SERVER',
    durationMs: 142.5,
    offsetPercent: 0,
    widthPercent: 100,
    status: 'OK',
    attributes: { 'http.method': 'POST', 'http.status_code': '200', 'user.id': 'usr_8819' },
    children: [
      {
        id: 'span-002',
        name: 'POST /v1/tokens/verify',
        service: 'auth-service',
        kind: 'CLIENT',
        durationMs: 18.2,
        offsetPercent: 5,
        widthPercent: 13,
        status: 'OK',
        attributes: { 'http.status_code': '200', 'rpc.method': 'VerifyToken' },
      },
      {
        id: 'span-003',
        name: 'SELECT FROM inventory WHERE sku = ?',
        service: 'inventory-service',
        kind: 'INTERNAL',
        durationMs: 24.6,
        offsetPercent: 22,
        widthPercent: 17,
        status: 'OK',
        attributes: { 'db.system': 'postgresql', 'db.statement': 'SELECT * FROM inventory' },
      },
      {
        id: 'span-004',
        name: 'POST /v2/charge (Stripe Gateway)',
        service: 'payment-gateway',
        kind: 'CLIENT',
        durationMs: 82.4,
        offsetPercent: 42,
        widthPercent: 58,
        status: 'ERROR',
        attributes: { 'http.status_code': '502', 'payment.error': 'Gateway Timeout' },
      },
    ],
  };

  const renderSpanTree = (span: SpanNode, level = 0) => {
    return (
      <div key={span.id} className="space-y-1">
        <div
          onClick={() => setSelectedSpan(span)}
          className="grid grid-cols-12 items-center gap-2 p-2 rounded-lg hover:bg-slate-800/60 cursor-pointer transition-colors border border-transparent hover:border-slate-700/60"
        >
          {/* Service & Span Name */}
          <div className="col-span-5 flex items-center gap-2 overflow-hidden" style={{ paddingLeft: `${level * 20}px` }}>
            {level > 0 && <CornerDownRight className="w-3 h-3 text-slate-500 shrink-0" />}
            <span className={`w-2 h-2 rounded-full shrink-0 ${span.status === 'ERROR' ? 'bg-rose-500' : 'bg-emerald-400'}`} />
            <span className="text-xs font-bold text-slate-200 truncate">{span.service}</span>
            <span className="text-[11px] text-slate-400 font-mono truncate">{span.name}</span>
          </div>

          {/* Span Kind & Status */}
          <div className="col-span-2 flex items-center gap-2">
            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-300 font-mono">
              {span.kind}
            </span>
            {span.status === 'ERROR' ? (
              <span className="text-[10px] text-rose-400 flex items-center gap-0.5"><AlertCircle className="w-3 h-3" /> 502</span>
            ) : (
              <span className="text-[10px] text-emerald-400 flex items-center gap-0.5"><CheckCircle className="w-3 h-3" /> 200</span>
            )}
          </div>

          {/* Flamegraph Bar */}
          <div className="col-span-4 relative h-6 bg-dark-900 rounded overflow-hidden border border-slate-800/60">
            <div
              className={`absolute top-0 bottom-0 rounded transition-all flame-bar ${
                span.status === 'ERROR'
                  ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                  : level === 0
                  ? 'bg-gradient-to-r from-cyan-600 to-emerald-400'
                  : 'bg-gradient-to-r from-violet-600 to-indigo-400'
              }`}
              style={{
                left: `${span.offsetPercent}%`,
                width: `${Math.max(span.widthPercent, 5)}%`,
              }}
            />
          </div>

          {/* Duration */}
          <div className="col-span-1 text-right text-xs font-mono text-cyan-300 font-semibold">
            {span.durationMs} ms
          </div>
        </div>

        {span.children?.map((child) => renderSpanTree(child, level + 1))}
      </div>
    );
  };

  return (
    <div className="glass-panel p-5 rounded-2xl border border-slate-800/80">
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <GitCommit className="w-4 h-4 text-cyan-400" /> Distributed Tracing Flamegraph Waterfall
          </h3>
          <p className="text-xs text-slate-400">Trace ID: <span className="font-mono text-cyan-400">4bf92f3577b34da6a3ce929d0e0e4736</span> (4 spans executed across 4 microservices)</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-300 bg-dark-900 border border-slate-800 px-3 py-1 rounded-lg">
            Total Duration: <strong className="text-cyan-300 font-mono">142.5 ms</strong>
          </span>
        </div>
      </div>

      {/* Flamegraph Tree View */}
      <div className="bg-dark-900/90 rounded-xl p-3 border border-slate-800/80 space-y-1">
        {renderSpanTree(sampleTrace)}
      </div>

      {/* Selected Span Details */}
      {selectedSpan && (
        <div className="mt-4 p-4 rounded-xl bg-dark-900 border border-slate-800 text-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-slate-200">Span Inspector: {selectedSpan.name}</span>
            <button onClick={() => setSelectedSpan(null)} className="text-slate-400 hover:text-slate-200">Close ✕</button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <span className="text-slate-400">Service Name:</span> <strong className="text-slate-200">{selectedSpan.service}</strong>
            </div>
            <div>
              <span className="text-slate-400">Execution Latency:</span> <strong className="text-cyan-300">{selectedSpan.durationMs} ms</strong>
            </div>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-800">
            <span className="text-slate-400 block mb-1">Span Attributes:</span>
            <pre className="p-2 rounded bg-slate-950 text-emerald-300 font-mono text-[11px]">
              {JSON.stringify(selectedSpan.attributes, null, 2)}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
};
