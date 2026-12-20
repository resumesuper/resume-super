import { handleRequest } from './api.ts'
import { signInFrame } from './sign-in.ts'
export { DailyBudget } from './budget.ts'
export default {
  fetch(request, env) {
    return new URL(request.url).pathname === '/v1/sign-in'
      ? signInFrame(request, env)
      : handleRequest(request, env)
  },
} satisfies ExportedHandler<Env>
