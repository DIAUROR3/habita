"use client";

import { useEffect, useState } from "react";

type ResourceState<T> = { data?: T; error?: unknown; pending: boolean };

export function usePropertyResource<T>(load: (signal: AbortSignal) => Promise<T>, revision = 0) {
  const [state, setState] = useState<ResourceState<T>>({ pending: true });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => { if (!controller.signal.aborted) setState({ data, pending: false }); },
      (error: unknown) => { if (!controller.signal.aborted) setState({ error, pending: false }); },
    );
    return () => controller.abort();
  }, [load, attempt, revision]);

  function retry() {
    setState({ pending: true });
    setAttempt((current) => current + 1);
  }

  return { ...state, retry };
}
