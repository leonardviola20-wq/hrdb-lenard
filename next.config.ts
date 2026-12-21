import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: ["192.168.1.220", "127.0.0.1", "localhost"],
  // Prisma's generated clients probe `process.cwd()` at runtime, which makes Turbopack treat the
  // project root as a traced dependency and pull every source file into each server bundle. The
  // generated clients are patched with `turbopackIgnore` hints by
  // `scripts/turbopack-ignore-generated-prisma.mjs` (run from `prisma:generate:sss`); this entry
  // suppresses the residual notice and keeps the query engine/schema in the deployed output.
  turbopack: {
    ignoreIssue: [
      {
        path: "**/prisma/generated/**",
        title: "Dynamic filesystem access causes tracing of the whole project",
      },
    ],
  },
  outputFileTracingIncludes: {
    "/**": ["./prisma/generated/**"],
  },
  experimental: {
    agentUpgrade: "security",
    serverActions: {
      allowedOrigins: [
        "192.168.1.220:3000",
        "127.0.0.1:3000",
        "localhost:3000",
        "hrdb-lenard.vercel.app",
      ],
    },
  },
};

export default nextConfig;
