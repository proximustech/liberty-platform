#!/usr/bin/env node
// Copies the non-TypeScript files (EJS views, static assets, language packs,
// JSON, ...) from src/ into dist/ so that `node dist/server.js` resolves every
// asset relative to its own __dirname, exactly like `ts-node src/server.ts`.
//
// Runs after `tsc`; compiled .js files are left untouched because no source
// file shares a basename between .ts and .js.

const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const from = path.join(root, "src");
const to = path.join(root, "dist");

const EXCLUDED_DIRS = new Set(["node_modules", ".git", "dist"]);
// TypeScript sources plus editor/OS backup files (*.bak, *.orig, *.swp, *~).
const EXCLUDED_EXTENSIONS = new Set([".ts", ".tsx", ".bak", ".orig", ".swp"]);

function shouldCopy(source) {
  const name = path.basename(source);
  const stat = fs.statSync(source);

  if (stat.isDirectory()) {
    return !EXCLUDED_DIRS.has(name);
  }

  return !EXCLUDED_EXTENSIONS.has(path.extname(name)) && !name.endsWith("~");
}

fs.mkdirSync(to, { recursive: true });
fs.cpSync(from, to, { recursive: true, filter: shouldCopy });

console.log(
  `BUILD: Copied non-TypeScript assets from ${path.relative(root, from)}/ to ${path.relative(root, to)}/`,
);
