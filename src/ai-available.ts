export const aiAvailable =
  typeof location !== 'undefined' &&
  ['http://127.0.0.1:5173', 'http://127.0.0.1:4180'].includes(location.origin)
