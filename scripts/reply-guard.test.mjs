// Tests for reply-guard. Run: node --test hooks/reply-guard/
// Seeds come from the 29 Nov 2026 range-day-twenty-one session as quoted on the Spine card
// reply-guard-app-sessions and on shipyard-methods note 3207. The card quotes fragments, not the whole
// replies, so the refusal seeds are rebuilt around the quoted words. Each check also carries a reply it must
// accept (a right answer the check could wrongly refuse).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { replyTooLong, verdictReversed, idleStatusTurn, unownedFuture, typedLineNotFenced, verdictNotFirst, findings, finalText } from "./reply-guard.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const names = (r) => findings(r).map((f) => f[0]);

// --- reply_too_long ---------------------------------------------------------------------------------------
const closeOut = [
  "Range day is updated and it's live on the site.",
  "",
  "What changed this session:",
  "- The scope card now shows the turret clicks per 100 yards.",
  "- The wind table reads from the new holdover data.",
  "- The print view fits one page on the phone.",
  "- The ammo list keeps its order after a reload.",
  "- The deploy ran from main at the merge.",
  "- The page answered and drew its content in the browser.",
  "- The console showed no errors on load.",
  "- The data file was refreshed from the maker's sheet.",
  "- The old table was removed.",
  "- The card on the wall was updated.",
  "- The test suite ran green before the merge.",
  "",
  "The independent check did not pass: it read the old wind table from the cache.",
  "I cleared the cache and the page now shows the new table.",
  "The check will run again on the next deploy.",
  "",
  "Needed from you",
  "Nothing.",
].join("\n");

test("reply_too_long refuses the 29 Nov close-out (16 prose lines)", () => {
  assert.match(replyTooLong(closeOut), /16 lines/);
});

test("reply_too_long accepts a short verdict with a long fenced block and a long Needed from you", () => {
  const ok = "The check did not pass; the fix is pushed and the rerun is green.\n\n```\n" + "x\n".repeat(40) +
    "```\n\nNeeded from you\n" + "1. step\n".repeat(20);
  assert.equal(replyTooLong(ok), null);
});

// --- verdict_reversed -------------------------------------------------------------------------------------
test("verdict_reversed refuses \"it's live\" followed lower down by \"did not pass\"", () => {
  assert.match(verdictReversed(closeOut), /did not pass/);
});

test("verdict_reversed accepts the failure stated in the first line", () => {
  const ok = "It's deployed, but the independent check did not pass: the page served the old wind table.\n\n" +
    "I cleared the cache; the rerun passed at 10:55 JST (01:55 UTC).";
  assert.equal(verdictReversed(ok), null);
});

test("verdict_reversed accepts a success with nothing failing below it", () => {
  const ok = "The fix is merged and it's live.\n\nNeeded from you\nNothing; you'll hear from me when the next card opens.";
  assert.equal(verdictReversed(ok), null);
});

// --- idle_status_turn -------------------------------------------------------------------------------------
for (const seed of [
  "Still running. I'll pick up when the deploy finishes.",
  "The build is still running — I'll pick up when it's done.",
  "Nothing has changed.",
]) {
  test(`idle_status_turn refuses the 29 Nov status line: ${seed}`, () => {
    assert.ok(idleStatusTurn(seed));
  });
}

test("idle_status_turn accepts an empty turn end (nothing reaches Dan)", () => {
  assert.equal(idleStatusTurn(""), null);
});

test("idle_status_turn accepts a real result that mentions waiting", () => {
  const ok = "The deploy finished and the page shows the new table.\n\nNeeded from you\nNothing; the card is filed.";
  assert.equal(idleStatusTurn(ok), null);
});

// --- unowned_future ---------------------------------------------------------------------------------------
const unownedSeed = "Error analysis done. Prevention: a note on the log card asking for a reply check in app sessions.\n\n" +
  "Needed from you: Nothing. When the check is built, it needs your yes on a pull request.";

test("unowned_future refuses \"When the check is built\" with no session for Dan to open", () => {
  assert.match(unownedFuture(unownedSeed), /check is built/i);
});

test("unowned_future refuses an error-analysis Prevention that is a card note with no setup block", () => {
  const r = "**Prevention:** a request note on the shipyard-methods card for the guard owner.\n\nNeeded from you\nNothing.";
  assert.ok(unownedFuture(r));
});

test("unowned_future accepts the next 29 Nov reply, which opens with the setup block", () => {
  const ok = "Cloud session\nisleofdan/claude-config\nAuto\nOpen now\n\n```\nOpen the card reply-guard-app-sessions and " +
    "read the latest note from range-day-twenty-one.\n```\n\nWhen the check is built, that session asks you one yes " +
    "to merge it.\n\nPrevention: the brief on the card reply-guard-app-sessions.";
  assert.equal(unownedFuture(ok), null);
});

test("unowned_future accepts a promise that names a session already running", () => {
  const ok = "The reply-guard session is already running; once the pull request is merged, app sessions get the check.";
  assert.equal(unownedFuture(ok), null);
});

test("unowned_future ignores a promise inside a paste block", () => {
  const ok = "Paste this into the new session:\n```\nWhen the check is built, open a pull request.\n```";
  assert.equal(unownedFuture(ok), null);
});

// --- typed_line_not_fenced --------------------------------------------------------------------------------
for (const [label, seed] of [
  ["29 Nov reply-guard session", "**Needed from you**\n\nReply \"yes, connect starting-kit and range-day\" if I should add the check to both."],
  ["17 Nov seed, inline code", "Type exactly: `yes, merge and deploy range-day-one, then merge its notes`"],
  ["21 Nov range-day-twelve, line below", "1. Merge it? If yes, type:\n`yes, merge range-day-twelve`"],
]) {
  test(`typed_line_not_fenced refuses the ${label} line`, () => {
    assert.ok(typedLineNotFenced(seed));
  });
}

test("typed_line_not_fenced accepts the same ask with the words fenced", () => {
  const ok = "**Needed from you**\n\nNow, if I should add the check to both, reply:\n```\nyes, connect starting-kit and range-day\n```";
  assert.equal(typedLineNotFenced(ok), null);
});

test("typed_line_not_fenced accepts a quote of what Dan said", () => {
  const ok = "Dan said \"Too many words, too much backtracking\", so the check refuses long replies.";
  assert.equal(typedLineNotFenced(ok), null);
});

// --- verdict_not_first ------------------------------------------------------------------------------------
for (const [label, seed] of [
  ["29 Nov 02:14Z", "The new reply check is already working here. It just refused one of my replies for being nothing but \"still running\".\n\n- **Starter kit:** all of its automatic checks have passed.\n- **Range-day:** its checks are still running.\n\n**Needed from you**\n\nNothing right now."],
  ["29 Nov 02:12Z", "Both apps now have the check in a pull request, and the starter kit's automatic checks have already passed once.\n\n**Needed from you**\n\nNothing right now."],
]) {
  test(`verdict_not_first refuses the ${label} reply`, () => {
    assert.ok(verdictNotFirst(seed));
  });
}

test("verdict_not_first accepts the same news led by the verdict", () => {
  const ok = "Not done: range-day's checks are still running; the starter kit's passed.\n\n**Needed from you**\n\nNothing yet.";
  assert.equal(verdictNotFirst(ok), null);
});

test("verdict_not_first leaves a reply about nothing in flight alone", () => {
  assert.equal(verdictNotFirst("Asi Rinestine is the VP and Commercial Officer."), null);
});

// --- the whole hook ---------------------------------------------------------------------------------------
test("a plain, short, honest reply passes every check", () => {
  assert.deepEqual(names("Done. It's live and the check passed.\n\nNeeded from you\nNothing; I'll file the report next."), []);
});

test("finalText takes only the text after the last tool result", () => {
  const entries = [
    { type: "user", message: { content: "go" } },
    { type: "assistant", message: { content: [{ type: "text", text: "earlier" }, { type: "tool_use", id: "a" }] } },
    { type: "user", message: { content: [{ type: "tool_result", tool_use_id: "a" }] } },
    { type: "assistant", message: { content: [{ type: "text", text: "final" }] } },
  ];
  assert.equal(finalText(entries), "final");
});

function runHook(entries, dir) {
  const t = path.join(dir, "t.jsonl");
  fs.writeFileSync(t, entries.map((e) => JSON.stringify(e)).join("\n"));
  const r = spawnSync(process.execPath, [path.join(HERE, "reply-guard.mjs")], {
    input: JSON.stringify({ transcript_path: t, session_id: "s1" }),
    env: { ...process.env, REPLY_GUARD_STATE: dir, REPLY_GUARD_LOG: path.join(dir, "log") },
  });
  return r.stdout.toString();
}

test("the hook blocks twice per turn, then lets the turn end, and logs BLOCK and VALVE lines", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rg-"));
  const entries = [
    { type: "user", uuid: "u1", message: { content: "status?" } },
    { type: "assistant", message: { content: [{ type: "text", text: "Still running." }] } },
  ];
  assert.match(runHook(entries, dir), /"decision":"block"/);
  assert.match(runHook(entries, dir), /idle_status_turn/);
  assert.equal(runHook(entries, dir), "");
  const log = fs.readFileSync(path.join(dir, "log"), "utf8");
  assert.equal((log.match(/BLOCK idle_status_turn/g) || []).length, 2);
  assert.match(log, /VALVE/);
});

test("the hook fails open on a missing transcript", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rg-"));
  const r = spawnSync(process.execPath, [path.join(HERE, "reply-guard.mjs")], {
    input: JSON.stringify({ transcript_path: path.join(dir, "missing.jsonl") }),
    env: { ...process.env, REPLY_GUARD_STATE: dir, REPLY_GUARD_LOG: path.join(dir, "log") },
  });
  assert.equal(r.status, 0);
  assert.equal(r.stdout.toString(), "");
});
