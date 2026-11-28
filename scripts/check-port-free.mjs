/**
 * Preflight guard for `npm run build`.
 *
 * `prisma generate` rewrites the query engine DLL inside the generated client. On Windows a
 * running `next dev` keeps that DLL loaded, so the rename fails with EPERM and the build dies
 * before Next.js even starts - which looks like a code error but is only a file lock.
 *
 * This script fails fast with an actionable message instead. Exit code 1 stops the build.
 */
import { execFileSync } from "node:child_process";
import { createConnection } from "node:net";

const PORT = Number(process.env.PORT || 3000);

function portInUse(port) {
  return new Promise((resolve) => {
    const socket = createConnection({ port, host: "127.0.0.1" });
    const finish = (inUse) => {
      socket.destroy();
      resolve(inUse);
    };
    socket.setTimeout(400);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
  });
}

function nodeServersOnPort(port) {
  // netstat -ano gives "TCP 0.0.0.0:3000 ... LISTENING <pid>"; map the pid to a process name.
  try {
    const table = execFileSync("netstat", ["-ano"], { encoding: "utf8" });
    const pids = new Set();
    for (const line of table.split(/\r?\n/)) {
      if (!/LISTENING/.test(line)) continue;
      if (!new RegExp(`[:.]${port}\\s`).test(line)) continue;
      const pid = line.trim().split(/\s+/).pop();
      if (pid && pid !== "0") pids.add(pid);
    }
    const names = [];
    for (const pid of pids) {
      try {
        const out = execFileSync("tasklist", ["/FI", `PID eq ${pid}`, "/FO", "CSV", "/NH"], { encoding: "utf8" });
        const name = out.split(",")[0]?.replace(/"/g, "").trim();
        if (name) names.push(`${name} (pid ${pid})`);
      } catch {
        // Process may have exited between calls; ignore.
      }
    }
    return names;
  } catch {
    return [];
  }
}

const busy = await portInUse(PORT);
if (busy) {
  const owners = nodeServersOnPort(PORT);
  console.error(`\n  Cannot build: port ${PORT} is in use${owners.length ? ` by ${owners.join(", ")}` : ""}.`);
  console.error("  A running `npm run dev` keeps the Prisma query engine DLL loaded, so");
  console.error("  `prisma generate` fails with EPERM during the build.\n");
  console.error("  Stop the dev server, then run the build again.\n");
  process.exit(1);
}

console.log(`No dev server on port ${PORT}.`);
