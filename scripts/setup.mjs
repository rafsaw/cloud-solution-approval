// Entry point of `npm run setup`. Plain JavaScript on purpose: it must run on Node versions
// that cannot load `.ts` files, so it can tell the user to upgrade instead of crashing.
const [major = 0, minor = 0] = process.versions.node.split(".").map(Number);

// Unflagged `.ts` support: 22.18+ on the 22 line, 23.6+ on the 23 line, every release from 24 on.
if (major < 22 || (major === 22 && minor < 18) || (major === 23 && minor < 6)) {
  process.stderr.write(
    `✘ prerequisites failed — Node.js 22.18+ required, found v${process.versions.node}\n` +
      "  → Install a current Node.js 22 LTS (or newer), then re-run npm run setup.\n",
  );
  process.exitCode = 1;
} else {
  const { main } = await import("./setup/main.ts");
  process.exitCode = main();
}
