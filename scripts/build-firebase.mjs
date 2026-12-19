// Builds a fully static copy of the site in ./out for Firebase Hosting (free Spark plan).
// The Next.js API routes aren't needed with Firebase, so they're moved aside during the build.
import fs from "fs";
import { spawnSync } from "child_process";
const API = "app/api", OFF = ".api_off";
if (fs.existsSync(API)) fs.renameSync(API, OFF);
let code = 1;
try {
  code = spawnSync("npx", ["next", "build"], { stdio: "inherit", shell: true, env: { ...process.env, NEXT_PUBLIC_BACKEND: "firebase", EXPORT: "1" } }).status;
} finally { if (fs.existsSync(OFF)) fs.renameSync(OFF, API); }
process.exit(code ?? 1);
