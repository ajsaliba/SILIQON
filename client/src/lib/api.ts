import { useEffect, useState } from "react";

export interface Pin {
  signal: string;
  direction: "Input" | "Output" | "Bidir";
  location: string;
  bank: number | null;
  vrefGroup: string;
  ioStandard: string;
  group: string;
}

export interface DesignDetail {
  id: string;
  name: string;
  description: string;
  topLevel: string;
  uses: string[];
  sources: { path: string; content: string }[];
}

type State<T> = { data: T | null; error: string | null; loading: boolean };

/** Minimal fetch hook; responses are cached per URL for the session. */
const cache = new Map<string, unknown>();

export function useApi<T>(url: string | null): State<T> {
  const [state, setState] = useState<State<T>>(() =>
    url && cache.has(url) ? { data: cache.get(url) as T, error: null, loading: false } : { data: null, error: null, loading: !!url },
  );

  useEffect(() => {
    if (!url) return;
    if (cache.has(url)) {
      setState({ data: cache.get(url) as T, error: null, loading: false });
      return;
    }
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fetch(url)
      .then(async (r) => {
        if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
        return (await r.json()) as T;
      })
      .then((data) => {
        cache.set(url, data);
        if (alive) setState({ data, error: null, loading: false });
      })
      .catch((e: Error) => alive && setState({ data: null, error: e.message, loading: false }));
    return () => {
      alive = false;
    };
  }, [url]);

  return state;
}

export function pinsUrl(group?: string, q?: string): string {
  const p = new URLSearchParams();
  if (group) p.set("group", group);
  if (q) p.set("q", q);
  return `/api/pins?${p}`;
}
