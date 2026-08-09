import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const sendLog = () => {
        const services = ['order-service', 'payment-gateway', 'auth-service', 'inventory-service'];
        const severities = ['INFO', 'INFO', 'INFO', 'WARN', 'ERROR'];
        const randomSvc = services[Math.floor(Math.random() * services.length)];
        const randomSev = severities[Math.floor(Math.random() * severities.length)];

        const data = {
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

        controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      };

      const interval = setInterval(sendLog, 1500);

      req.signal.addEventListener('abort', () => {
        clearInterval(interval);
        controller.close();
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
    },
  });
}
