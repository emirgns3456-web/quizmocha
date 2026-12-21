import path from "node:path";
import type { NextConfig } from "next";

function originOf(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

const isDev = process.env.NODE_ENV === "development";
const apiOrigin = originOf(process.env.NEXT_PUBLIC_API_BASE);
const supabaseOrigin = originOf(process.env.NEXT_PUBLIC_SUPABASE_URL);

// connect-src must cover the Go game API (HTTP + WebSocket), Supabase Auth /
// REST and, in local development, the Next.js HMR socket.
const connectSources = new Set<string>([
  "'self'",
  "https://*.supabase.co",
  "wss://*.supabase.co",
  "https://api.quizmocha.com.tr",
  "wss://api.quizmocha.com.tr",
]);
for (const origin of [apiOrigin, supabaseOrigin]) {
  if (!origin) continue;
  connectSources.add(origin);
  const url = new URL(origin);
  connectSources.add(`${url.protocol === "https:" ? "wss:" : "ws:"}//${url.host}`);
}
if (isDev) {
  connectSources.add("ws://localhost:*");
  connectSources.add("ws://127.0.0.1:*");
}

const supabaseSources = ["https://*.supabase.co", supabaseOrigin]
  .filter(Boolean)
  .join(" ");

// The app is statically prerendered, so Next.js' inline bootstrap scripts and
// the theme boot script require 'unsafe-inline' for scripts and styles. All
// other directives stay locked down to our own origins and the services the
// game actually talks to.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${supabaseSources}`,
  "font-src 'self' data:",
  `connect-src ${[...connectSources].join(" ")}`,
  "media-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  `frame-src 'self' ${supabaseSources}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  `form-action 'self' ${supabaseSources}`,
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Pin the workspace root to `web/`; a stray package-lock.json in the repo's
  // parent folder otherwise makes Next guess a wider root and warn.
  turbopack: {
    root: path.resolve(__dirname),
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), payment=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
