/**
 * Post-generate step for the Prisma clients.
 *
 * Prisma Client does not emit Turbopack ignore hints, so tracing a generated client with
 * Turbopack reports `process.cwd()` filesystem probes as "dynamic filesystem access causes
 * tracing of the whole project" (the generated `schema.prisma`/query-engine lookups, the env
 * file lookup, and the optional `require()` probes inside the Prisma runtime).
 *
 * Scoping those probes keeps the deployed server bundle to `prisma/generated/**` plus the
 * files Prisma actually reads at runtime, instead of tracing the entire project.
 *
 * Run this after every `prisma generate` (see `prisma:generate:sss` / `postinstall`).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const marker = "turbopackIgnore: true";
const generatedRoot = path.join(root, "prisma", "generated");
const clientNames = ["client", "sss-reports", "sss-loans"];

/**
 * `path.join()` in the generated entrypoint is either a bundling annotation or the bundled-client
 * schema lookup; both resolve under the project root and must not widen tracing.
 */
function ignorePathJoins(contents) {
  const out = [];
  for (const line of contents.split("\n")) {
    const trimmed = line.trimStart();
    if (trimmed.startsWith("//") || trimmed.startsWith("*") || trimmed.startsWith("/*")) {
      out.push(line);
      continue;
    }
    out.push(line.replace(/path\.join\((?!\s*\/\*turbopackIgnore)/g, `path.join(/*${marker}*/ `));
  }
  return out.join("\n");
}

/**
 * The bundled Prisma runtime reads `.env` from `process.cwd()` (dotenv) and probes engine/env
 * files. Those reads are dynamic, so Turbopack traces the whole project; the env file itself is
 * already loaded by Next.js, so the probes can be ignored safely.
 */
function ignoreRuntimeReads(contents) {
  return contents.replace(/\.readFileSync\(\s*(?!\/\*turbopackIgnore)/g, `.readFileSync(/*${marker}*/ `);
}

for (const name of clientNames) {
  const directory = path.join(generatedRoot, name);
  const targets = [
    { file: path.join(directory, "index.js"), patch: ignorePathJoins },
    { file: path.join(directory, "runtime", "library.js"), patch: ignoreRuntimeReads },
  ];
  let updated = 0;
  for (const { file, patch } of targets) {
    if (!existsSync(file)) continue;
    const original = readFileSync(file, "utf8");
    const next = patch(original);
    if (next === original) continue;
    writeFileSync(file, next);
    updated += 1;
  }
  console.log(`Turbopack ignore hints: prisma/generated/${name} (${updated} file(s) updated)`);
}
