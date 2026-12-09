#!/usr/bin/env node
// Copies the non-TypeScript files (EJS views, static assets, language packs,
// JSON, ...) from src/ into dist/ so that `node dist/server.js` resolves every
// asset relative to its own __dirname, exactly like `ts-node src/server.ts`.
//
// Runs after `tsc`; compiled .js files are left untouched because no source
// file shares a basename between .ts and .js.

const fs = require("fs");
const path = require("path");
const { resolvePlugins } = require("./plugin-selection");

const root = path.resolve(__dirname, "..");
const from = path.join(root, "src");
const to = path.join(root, "dist");
const pluginsFrom = path.join(from, "plugins");
const staticFrom = path.join(from, "static");
const { requested } = resolvePlugins(root, process.argv.slice(2));

const EXCLUDED_DIRS = new Set(["node_modules", ".git", "dist"]);
// TypeScript sources plus editor/OS backup files (*.bak, *.orig, *.swp, *~).
const EXCLUDED_EXTENSIONS = new Set([".ts", ".tsx", ".bak", ".orig", ".swp"]);

// Shared static dirs that must not ship yet, independently of plugin selection.
const EXCLUDED_STATIC_DIRS = new Set(["_lib"]);

function isPrivatePluginDir(source) {
  return (
    path.dirname(source) === pluginsFrom && path.basename(source).startsWith("_")
  );
}

// src/static/_<plugin> mirrors a private plugin and follows the same rule.
// Other "_" dirs (e.g. the shared src/static/_lib) are always shipped.
function isPrivatePluginStaticDir(source) {
  if (path.dirname(source) !== staticFrom) {
    return false;
  }
  const name = path.basename(source);
  return name.startsWith("_") && fs.existsSync(path.join(pluginsFrom, name));
}

function isInsidePlugins(source) {
  const relative = path.relative(pluginsFrom, source);
  return (
    relative !== "" &&
    !relative.startsWith("..") &&
    !path.isAbsolute(relative)
  );
}

function shouldCopy(source) {
  const name = path.basename(source);
  const stat = fs.statSync(source);

  if (stat.isDirectory()) {
    if (EXCLUDED_DIRS.has(name)) {
      return false;
    }
    // Shared static dirs kept out of the build on purpose (see set above).
    if (path.dirname(source) === staticFrom && EXCLUDED_STATIC_DIRS.has(name)) {
      return false;
    }
    // "ignore" directories inside plugins hold fixtures/notes, never runtime files.
    if (name === "ignore" && isInsidePlugins(source)) {
      return false;
    }
    // Private plugins are only copied when requested on the command line.
    if (isPrivatePluginDir(source)) {
      return requested.includes(name);
    }
    // Their src/static/_<plugin> mirror follows the plugin selection.
    if (isPrivatePluginStaticDir(source)) {
      return requested.includes(name);
    }
    return true;
  }

  return !EXCLUDED_EXTENSIONS.has(path.extname(name)) && !name.endsWith("~");
}

fs.mkdirSync(to, { recursive: true });
fs.cpSync(from, to, { recursive: true, filter: shouldCopy });

console.log(
  `BUILD: Copied non-TypeScript assets from ${path.relative(root, from)}/ to ${path.relative(root, to)}/`,
);
