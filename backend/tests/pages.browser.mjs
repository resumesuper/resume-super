// Reuse the end-to-end scenarios with the built Pages site. All requests are
// intercepted locally, including the Worker, Google and public job lookup.
process.env.TEST_PAGES = '1'
await import('./budget.browser.mjs')
