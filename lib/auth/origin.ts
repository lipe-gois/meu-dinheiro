import 'server-only';

export function appOrigin() {
  const hosted = process.env.VERCEL_URL;
  const configured = process.env.APP_URL || (hosted ? `https://${hosted}` : 'http://localhost:3000');
  return new URL(configured).origin;
}
