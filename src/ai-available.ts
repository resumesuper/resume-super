// Standalone builds never activate a local Worker, even on the test port.
export const aiAvailable =
  typeof location !== 'undefined' &&
  ((import.meta.env.DEV && import.meta.env.MODE === 'pilot' && location.origin === 'http://127.0.0.1:5173') ||
    (import.meta.env.MODE === 'test' && location.origin === 'http://127.0.0.1:4180'))
