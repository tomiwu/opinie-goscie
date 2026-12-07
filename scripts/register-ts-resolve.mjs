import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

// Node strip-types does not map a .js import to the .ts source file.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const parentURL = context.parentURL;
    if (!parentURL || !specifier.endsWith(".js") || specifier.includes("node_modules")) {
      return nextResolve(specifier, context);
    }
    const tsUrl = new URL(specifier.replace(/\.js$/, ".ts"), parentURL);
    if (!existsSync(fileURLToPath(tsUrl))) {
      return nextResolve(specifier, context);
    }
    return nextResolve(tsUrl.href, context);
  },
});
