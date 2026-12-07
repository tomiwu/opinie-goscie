import { runPurgeOnce } from "./purge.js";

process.stdout.write(`${JSON.stringify(runPurgeOnce())}\n`);
