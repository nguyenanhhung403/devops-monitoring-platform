import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PulseTrace | DevOps Monitoring & Distributed Tracing Platform',
  description: 'High-throughput real-time observability Micro-SaaS platform processing logs, metrics, and distributed traces with ClickHouse and Kafka.',
  keywords: ['DevOps', 'Observability', 'Distributed Tracing', 'ClickHouse', 'Kafka', 'Metrics', 'Logs'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="bg-dark-900 text-slate-100 min-h-screen selection:bg-cyan-500 selection:text-slate-950">
        {children}
      </body>
    </html>
  );
}
