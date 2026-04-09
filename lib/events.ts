type Listener = (event: string, payload: unknown) => void;

const listeners = new Set<Listener>();

export function emitRealtimeEvent(event: string, payload: unknown) {
  listeners.forEach((listener) => listener(event, payload));
}

export function subscribeRealtimeEvents(listener: Listener) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}
