import { Container, getContainer } from '@cloudflare/containers';

interface Env {
  API: DurableObjectNamespace<SwmsApi>;
  DATABASE_URL: string;
  SESSION_SECRET: string;
  ADMIN_TOKEN_SECRET: string;
  ADMIN_EMAIL: string;
  ADMIN_PASSWORD_HASH: string;
  ADMIN_ORIGIN?: string;
  GRIEVANCE_OFFICER_NAME?: string;
  GRIEVANCE_EMAIL?: string;
  GRIEVANCE_ADDRESS?: string;
  BREVO_API_KEY?: string;
  MAIL_FROM_EMAIL?: string;
  MAIL_FROM_NAME?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
}

const PASSED_THROUGH = [
  'DATABASE_URL', 'SESSION_SECRET', 'ADMIN_TOKEN_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD_HASH', 'ADMIN_ORIGIN',
  'GRIEVANCE_OFFICER_NAME', 'GRIEVANCE_EMAIL', 'GRIEVANCE_ADDRESS',
  'BREVO_API_KEY', 'MAIL_FROM_EMAIL', 'MAIL_FROM_NAME',
  'RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET', 'RAZORPAY_WEBHOOK_SECRET',
] as const;

export class SwmsApi extends Container<Env> {
  defaultPort = 3000;
  // The API keeps live connections and an hourly privacy clean-up job, so stay awake for a while after the last request.
  sleepAfter = '30m';

  constructor(ctx: DurableObjectState<{}>, env: Env) {
    super(ctx, env);
    // Hand worker secrets to the container; unset optional ones are skipped.
    this.envVars = Object.fromEntries(
      PASSED_THROUGH.filter((k) => env[k]).map((k) => [k, env[k] as string]),
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // One shared instance: the API holds its working data in memory and saves snapshots to Postgres,
    // so every request must reach the same container.
    return getContainer(env.API, 'main').fetch(request);
  },
};
