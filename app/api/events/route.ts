import { subscribeRealtimeEvents } from "@/lib/events";

export const dynamic = "force-dynamic";

export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    start(controller) {
      const push = (event: string, payload: unknown) => {
        const message = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
        controller.enqueue(encoder.encode(message));
      };

      push("connected", { ok: true, at: Date.now() });

      const unsubscribe = subscribeRealtimeEvents((event, payload) => {
        push(event, payload);
      });

      const pingInterval = setInterval(() => {
        push("ping", { at: Date.now() });
      }, 15000);

      return () => {
        clearInterval(pingInterval);
        unsubscribe();
      };
    }
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive"
    }
  });
}
