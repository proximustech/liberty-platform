#!/usr/bin/env node
// Resolves which plugins should take part in a build.
//
// Plugin directories whose name starts with "_" (src/plugins/_*) are private by
// convention and are left out of the build unless they are named explicitly on
// the command line:
//
//     npm run build _liberty_flag
//     npm run build _liberty_flag _assessor
//     npm run build --plugin=_liberty_flag,_assessor
//
// Non-underscore plugins are always built, so naming them is a no-op. The result
// is consumed by scripts/build.js (tsc) and scripts/build-assets.js (assets).

const fs = require("fs");
const path = require("path");

function parseRequestedPlugins(argv) {
  const requested = [];

  for (const arg of argv) {
    let value = "";

    if (arg.startsWith("--plugin=")) {
      value = arg.slice("--plugin=".length);
    } else if (!arg.startsWith("-")) {
      value = arg;
    }

    for (const name of value.split(",")) {
      const trimmed = name.trim();
      if (trimmed && !requested.includes(trimmed)) {
        requested.push(trimmed);
      }
    }
  }

  return requested;
}

function resolvePlugins(root, argv) {
  const pluginsDir = path.join(root, "src", "plugins");
  const requested = parseRequestedPlugins(argv);

  for (const name of requested) {
    // The names are interpolated into tsconfig paths and filesystem lookups, so
    // reject anything that is not a plain directory name.
    if (
      name === "." ||
      name === ".." ||
      name.includes("/") ||
      name.includes("\\")
    ) {
      throw new Error(
        `Invalid plugin name "${name}": expected a directory name from src/plugins/.`,
      );
    }

    const pluginDir = path.join(pluginsDir, name);
    if (!fs.existsSync(pluginDir) || !fs.statSync(pluginDir).isDirectory()) {
      throw new Error(
        `Unknown plugin "${name}": ${path.relative(root, pluginDir)} does not exist.`,
      );
    }
  }

  // Every "_"-prefixed plugin that was not requested is private and excluded.
  const excluded = fs
    .readdirSync(pluginsDir, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        entry.name.startsWith("_") &&
        !requested.includes(entry.name),
    )
    .map((entry) => entry.name);

  return { requested, excluded };
}

module.exports = { parseRequestedPlugins, resolvePlugins };
