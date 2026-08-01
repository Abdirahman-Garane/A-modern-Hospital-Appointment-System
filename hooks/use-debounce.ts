"use client";

import * as React from "react";

export function useDebounce<T>(value: T, delay = 400): T {
  const [debounced, setDebounced] = React.useState(value);

  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);

  return debounced;
}

export function useDebouncedCallback<A extends unknown[]>(
  callback: (...args: A) => void,
  delay = 400
) {
  const ref = React.useRef(callback);
  React.useEffect(() => {
    ref.current = callback;
  }, [callback]);

  return React.useCallback(
    (...args: A) => {
      const t = setTimeout(() => ref.current(...args), delay);
      return () => clearTimeout(t);
    },
    [delay]
  );
}
