#!/usr/bin/env node
// Cross-platform task runner for Noonshift (no dependencies, so it works on Windows without make).
//
//   node scripts/noonshift.mjs setup            install Python and Node dependencies
//   node scripts/noonshift.mjs seed             create the database and load the 120 synthetic factories
//   node scripts/noonshift.mjs dev [api|web]    run the API and the web app together (or one of them)
//
// api: FastAPI on 8811. web: the Noonshift app on 3100, which proxies /core/* to the API.
// PYTHON overrides the interpreter:  PYTHON=path/to/python node scripts/noonshift.mjs dev

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const WIN = process.platform === "win32";
const PYTHON = process.env.PYTHON || (WIN ? "python" : "python3");
const API_DIR = join(ROOT, "services", "api", "backend");
const API_ENV = { ...process.env, PYTHONPATH: "." };

const APPS = {
  api: { color: 36, cwd: API_DIR, env: API_ENV, cmd: PYTHON, args: ["-m", "uvicorn", "app.main:app", "--port", "8811", "--reload"], url: "http://127.0.0.1:8811/docs" },
  web: { color: 32, cwd: join(ROOT, "apps", "web"), cmd: "npm", args: ["run", "dev"], url: "http://localhost:3100" },
};

const NODE_APPS = ["web"];

// npm is a .cmd shim on Windows and needs a shell; python does not, which keeps paths with spaces working.
const shellFor = (cmd) => WIN && cmd === "npm";

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { stdio: "inherit", shell: shellFor(cmd), ...opts });
  if (r.status !== 0) {
    console.error(`\n"${cmd} ${args.join(" ")}" failed (exit ${r.status ?? r.signal}).`);
    process.exit(r.status ?? 1);
  }
}

function setup() {
  console.log("Installing Python dependencies (services/api/requirements-dev.txt)");
  run(PYTHON, ["-m", "pip", "install", "-r", join(ROOT, "services", "api", "requirements-dev.txt")]);
  for (const name of NODE_APPS) {
    const cwd = APPS[name].cwd;
    console.log(`\nInstalling Node dependencies for ${name}`);
    run("npm", [existsSync(join(cwd, "package-lock.json")) ? "ci" : "install", "--no-audit", "--no-fund"], { cwd });
  }
  console.log("\nDone. Next: node scripts/noonshift.mjs seed, then node scripts/noonshift.mjs dev");
}

function seed() {
  run(PYTHON, ["-m", "alembic", "upgrade", "head"], { cwd: API_DIR, env: API_ENV });
  run(PYTHON, ["-m", "app.db.seed_loader"], { cwd: API_DIR, env: API_ENV });
}

function dev(requested) {
  const names = requested.length ? requested : Object.keys(APPS);
  const unknown = names.filter((n) => !APPS[n]);
  if (unknown.length) {
    console.error(`Unknown app: ${unknown.join(", ")}. Choose from: ${Object.keys(APPS).join(", ")}`);
    process.exit(2);
  }
  for (const n of names.filter((n) => NODE_APPS.includes(n))) {
    if (!existsSync(join(APPS[n].cwd, "node_modules"))) {
      console.error(`apps/${n} has no node_modules. Run: node scripts/noonshift.mjs setup`);
      process.exit(2);
    }
  }
  if (names.includes("api") && !existsSync(join(API_DIR, "induscope.db"))) {
    console.warn("No database found at services/api/backend/induscope.db. Run: node scripts/noonshift.mjs seed\n");
  }

  const width = Math.max(...names.map((n) => n.length));
  const children = [];
  let stopping = false;

  const stopAll = () => {
    if (stopping) return;
    stopping = true;
    for (const c of children) {
      if (c.exitCode !== null || !c.pid) continue;
      if (WIN) spawnSync("taskkill", ["/pid", String(c.pid), "/T", "/F"], { stdio: "ignore" });
      else c.kill("SIGTERM");
    }
  };
  process.on("SIGINT", () => { stopAll(); process.exit(0); });
  process.on("SIGTERM", () => { stopAll(); process.exit(0); });
  process.on("exit", stopAll);

  for (const name of names) {
    const a = APPS[name];
    const tag = `\x1b[${a.color}m${name.padEnd(width)} |\x1b[0m `;
    const child = spawn(a.cmd, a.args, { cwd: a.cwd, env: a.env ?? process.env, shell: shellFor(a.cmd), stdio: ["ignore", "pipe", "pipe"] });
    children.push(child);
    const pipe = (stream, out) => {
      let buf = "";
      stream.on("data", (d) => {
        buf += d.toString();
        const lines = buf.split(/\r?\n/);
        buf = lines.pop() ?? "";
        for (const l of lines) out.write(tag + l + "\n");
      });
    };
    pipe(child.stdout, process.stdout);
    pipe(child.stderr, process.stderr);
    child.on("error", (e) => console.error(tag + `could not start: ${e.message}`));
    child.on("exit", (code) => {
      if (!stopping) console.error(tag + `exited with code ${code}`);
    });
  }

  console.log("\nStarting " + names.map((n) => `${n} (${APPS[n].url})`).join(", ") + ". Press Ctrl+C to stop all.\n");
}

const [cmd, ...rest] = process.argv.slice(2);
if (cmd === "setup") setup();
else if (cmd === "seed") seed();
else if (cmd === "dev") dev(rest);
else {
  console.log("Usage: node scripts/noonshift.mjs <setup | seed | dev [api web]>");
  process.exit(cmd ? 2 : 0);
}
