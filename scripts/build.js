#!/usr/bin/env node
// Compiles the TypeScript and then the non-TypeScript assets into dist/.
//
// Underscore-prefixed plugins (src/plugins/_*) are private and are left out of
// the build unless they are named on the command line:
//
//     npm run build _liberty_flag
//
// The same selection drives both steps: tsc only compiles the requested plugin,
// and build-assets.js only copies its views/static files.

const { spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");
const { resolvePlugins } = require("./plugin-selection");

const root = path.resolve(__dirname, "..");

let requested;
let excluded;
try {
  ({ requested, excluded } = resolvePlugins(root, process.argv.slice(2)));
} catch (error) {
  console.error(`BUILD: ${error.message}`);
  process.exit(1);
}

if (requested.length > 0) {
  console.log(`BUILD: Including plugin(s): ${requested.join(", ")}`);
}

// The static tsconfig cannot express "exclude all _* except these", so generate
// a small config that overrides the exclude list for the current selection.
const tempConfig = path.join(root, ".tsconfig.build.tmp.json");
const config = {
  extends: "./tsconfig.build.json",
  exclude: [
    "node_modules",
    "**/node_modules",
    "dist",
    "tests",
    // Any "ignore" directory inside a plugin is build noise (fixtures, notes, ...).
    "src/plugins/**/ignore",
    ...excluded.map((name) => `src/plugins/${name}`),
  ],
};
fs.writeFileSync(tempConfig, `${JSON.stringify(config, null, 2)}\n`);

const tsc = path.join(
  root,
  "node_modules",
  ".bin",
  process.platform === "win32" ? "tsc.cmd" : "tsc",
);
let compileStatus;

try {
  const compile = spawnSync(
    tsc,
    ["-p", path.basename(tempConfig), "--noCheck"],
    {
      cwd: root,
      stdio: "inherit",
      shell: process.platform === "win32",
    },
  );

  if (compile.error) {
    throw compile.error;
  }
  compileStatus = compile.status ?? 1;
} finally {
  fs.rmSync(tempConfig, { force: true });
}

if (compileStatus !== 0) {
  process.exit(compileStatus);
}

const assets = spawnSync(
  process.execPath,
  [path.join(__dirname, "build-assets.js"), ...requested],
  {
    cwd: root,
    stdio: "inherit",
  },
);

if (assets.error) {
  throw assets.error;
}
process.exit(assets.status ?? 1);
