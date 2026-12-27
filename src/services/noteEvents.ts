type Listener = () => void;
const listeners = new Set<Listener>();

/** Tells every mounted screen that stored notes changed. */
export function notifyNotesChanged(): void {
  listeners.forEach(l => l());
}

export function onNotesChanged(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
