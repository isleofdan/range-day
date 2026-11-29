// Runs the reply check's own tests (scripts/reply-guard.test.mjs) as part of npm test.
// The check itself is the Stop hook in .claude/settings.json; its source is
// isleofdan/claude-config, hooks/reply-guard/. Copies here are not edited by hand.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

test("reply check: its own tests pass", () => {
  const r = spawnSync(process.execPath, ["--test", path.join(__dirname, "..", "scripts", "reply-guard.test.mjs")], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
