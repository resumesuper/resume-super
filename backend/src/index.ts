import { handleRequest } from './api.ts'
export { DailyBudget } from './budget.ts'
export default { fetch: handleRequest } satisfies ExportedHandler<Env>
