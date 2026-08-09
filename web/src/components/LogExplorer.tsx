'use client';

import React, { useState, useEffect } from 'react';
import { Terminal, Search, Filter, Pause, Play, Download, CheckCircle2, AlertTriangle, XCircle, Info } from 'lucide-react';

interface LogItem {
  id: string;
  timestamp: string;
  service: string;
  severity: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG';
  message: string;
  traceId: string;
  attributes: Record<string, string>;
}

export const LogExplorer: React.FC = () => {
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [isStreaming, setIsStreaming] = useState(true);
  const [filterSeverity, setFilterSeverity] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLog, setSelectedLog] = useState<LogItem | null>(null);

  useEffect(() => {
    // Generate initial logs
    const initialLogs: LogItem[] = [
      {
        id: '1',
        timestamp: new Date(Date.now() - 4000).toISOString(),
        service: 'order-service',
        severity: 'INFO',
        message: 'HTTP POST /api/v1/orders - Order #84920 initialized successfully',
        traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
        attributes: { 'http.status_code': '201', 'user.id': 'usr_9912' },
      },
      {
        id: '2',
        timestamp: new Date(Date.now() - 3000).toISOString(),
        service: 'payment-gateway',
        severity: 'WARN',
        message: 'Payment gateway API response delayed (Latency: 840ms)',
        traceId: '4bf92f3577b34da6a3ce929d0e0e4736',
        attributes: { 'http.status_code': '200', 'payment.provider': 'stripe' },
      },
      {
        id: '3',
        timestamp: new Date(Date.now() - 2000).toISOString(),
        service: 'auth-service',
        severity: 'ERROR',
        message: 'Redis Auth Token Validation Failed: Connection Timeout on node-03',
        traceId: '8a7b9c1d2e3f4a5b6c7d8e9f0a1b2c3d',
        attributes: { 'http.status_code': '500', 'db.system': 'redis' },
      },
    ];
    setLogs(initialLogs);

    if (!isStreaming) return;

    const interval = setInterval(() => {
      const services = ['order-service', 'payment-gateway', 'auth-service', 'inventory-service'];
      const severities: ('INFO' | 'WARN' | 'ERROR')[] = ['INFO', 'INFO', 'INFO', 'WARN', 'ERROR'];
      const randomSvc = services[Math.floor(Math.random() * services.length)];
      const randomSev = severities[Math.floor(Math.random() * severities.length)];

      const newLog: LogItem = {
        id: Math.random().toString(36).substring(7),
        timestamp: new Date().toISOString(),
        service: randomSvc,
        severity: randomSev,
        message:
          randomSev === 'ERROR'
            ? `Connection pool exhausted on database cluster (5xx Internal Error)`
            : randomSev === 'WARN'
            ? `Memory usage threshold reached on host node k8s-worker-04 (82% allocated)`
            : `Processed request batch successfully for service ${randomSvc}`,
        traceId: 'a1b2c3d4e5f67890123456789abcdef0',
        attributes: {
          'http.method': 'POST',
          'http.status_code': randomSev === 'ERROR' ? '500' : '200',
        },
      };

      setLogs((prev: LogItem[]) => [newLog, ...prev.slice(0, 49)]);
    }, 1500);

    return () => clearInterval(interval);
  }, [isStreaming]);

  const filteredLogs = logs.filter((log: LogItem) => {
    const matchesSev = filterSeverity === 'ALL' || log.severity === filterSeverity;
    const matchesQuery =
      searchQuery === '' ||
      log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.service.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.traceId.includes(searchQuery);
    return matchesSev && matchesQuery;
  });

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'ERROR':
        return <span className="px-2 py-0.5 rounded bg-rose-950/80 border border-rose-800/60 text-rose-400 font-mono text-[10px] flex items-center gap-1"><XCircle className="w-3 h-3" /> ERROR</span>;
      case 'WARN':
        return <span className="px-2 py-0.5 rounded bg-amber-950/80 border border-amber-800/60 text-amber-400 font-mono text-[10px] flex items-center gap-1"><AlertTriangle className="w-3 h-3" /> WARN</span>;
      default:
        return <span className="px-2 py-0.5 rounded bg-cyan-950/80 border border-cyan-800/60 text-cyan-400 font-mono text-[10px] flex items-center gap-1"><Info className="w-3 h-3" /> INFO</span>;
    }
  };

  return (
    <div className="glass-panel p-5 rounded-2xl border border-slate-800/80">
      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
            <Terminal className="w-4 h-4 text-cyan-400" /> Live Stream Log Explorer
          </h3>
          <span className="text-xs text-slate-400">Tailing Kafka Vector Stream ({filteredLogs.length} events buffered)</span>
        </div>

        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 w-full md:w-auto">
          {/* Lucene Search Input with Live Transpiler */}
          <div className="relative flex-1 md:flex-initial">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              id="log-search-input"
              type="text"
              placeholder="e.g. service:payment-gateway status:500 duration:>500ms"
              value={searchQuery}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearchQuery(e.target.value)}
              className="bg-dark-900 text-xs text-slate-200 pl-8 pr-3 py-1.5 rounded-lg border border-slate-800 focus:outline-none focus:border-cyan-500 w-full md:w-80 font-mono"
            />
          </div>

          {/* Severity Filter */}
          <div className="flex items-center gap-1 bg-dark-900 p-1 rounded-lg border border-slate-800">
            {['ALL', 'INFO', 'WARN', 'ERROR'].map((sev) => (
              <button
                key={sev}
                id={`filter-${sev}`}
                onClick={() => setFilterSeverity(sev)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-colors ${
                  filterSeverity === sev
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          {/* Pause/Play Stream Button */}
          <button
            id="btn-toggle-stream"
            onClick={() => setIsStreaming(!isStreaming)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors border ${
              isStreaming
                ? 'bg-amber-950/60 border-amber-800 text-amber-300 hover:bg-amber-900/60'
                : 'bg-emerald-950/60 border-emerald-800 text-emerald-300 hover:bg-emerald-900/60'
            }`}
          >
            {isStreaming ? <><Pause className="w-3.5 h-3.5" /> Pause Live</> : <><Play className="w-3.5 h-3.5" /> Resume Tail</>}
          </button>
        </div>
      </div>

      {/* Lucene Transpiled ClickHouse SQL Preview Bar */}
      {searchQuery.trim() !== '' && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-dark-900/90 border border-cyan-900/50 flex items-center gap-2 text-xs font-mono text-cyan-300">
          <span className="text-[10px] text-cyan-400 font-bold uppercase px-1.5 py-0.5 rounded bg-cyan-950 border border-cyan-800">Lucene Transpiler</span>
          <span className="text-slate-400">ClickHouse SQL:</span>
          <code className="text-emerald-400 font-semibold truncate">
            SELECT * FROM telemetry_logs WHERE tenant_id = 'org_demo' {searchQuery.includes('service:') ? `AND service_name = '${searchQuery.split('service:')[1]?.split(' ')[0]}'` : ''} {searchQuery.includes('status:') ? `AND attributes['http.status_code'] = '${searchQuery.split('status:')[1]?.split(' ')[0]}'` : ''} {searchQuery.includes('duration:') ? `AND duration_ms ${searchQuery.split('duration:')[1]?.split(' ')[0]}` : `AND body LIKE '%${searchQuery}%'`}
          </code>
        </div>
      )}


      {/* Log Feed Console */}
      <div className="bg-dark-900/90 rounded-xl p-3 border border-slate-800/80 font-mono text-xs max-h-[420px] overflow-y-auto space-y-1.5">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-slate-500">No log entries matched your filter criteria</div>
        ) : (
          filteredLogs.map((log: LogItem) => (

            <div
              key={log.id}
              onClick={() => setSelectedLog(log)}
              className="flex items-center gap-3 p-2 rounded-lg hover:bg-slate-800/60 cursor-pointer transition-colors border border-transparent hover:border-slate-700/60 group"
            >
              <span className="text-slate-500 text-[11px] shrink-0">{log.timestamp.substring(11, 19)}</span>
              {getSeverityBadge(log.severity)}
              <span className="text-cyan-400/90 font-semibold text-[11px] shrink-0">[{log.service}]</span>
              <span className="text-slate-300 truncate flex-1">{log.message}</span>
              <span className="text-slate-500 text-[10px] group-hover:text-cyan-400 transition-colors">Trace: {log.traceId.substring(0, 8)}...</span>
            </div>
          ))
        )}
      </div>

      {/* Selected Log Inspector Modal */}
      {selectedLog && (
        <div className="mt-4 p-4 rounded-xl bg-dark-900 border border-slate-800 text-xs">
          <div className="flex items-center justify-between mb-2">
            <span className="font-bold text-slate-200">Log Event Details & JSON Payload</span>
            <button onClick={() => setSelectedLog(null)} className="text-slate-400 hover:text-slate-200">Close ✕</button>
          </div>
          <pre className="p-3 rounded bg-slate-950 text-cyan-300 font-mono text-[11px] overflow-x-auto">
            {JSON.stringify(selectedLog, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};
