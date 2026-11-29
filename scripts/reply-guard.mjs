#!/usr/bin/env node
// reply-guard: a Claude Code Stop hook for app coding sessions (repos made from isleofdan/starting-kit).
//
// Why: app sessions run none of the promise-gate checks. On 29 Nov 2026 a range-day cloud session sent Dan
// eight bare "still waiting" turns, a close-out that said "it's live" and only lower down "The independent
// check did not pass", and then promised "when the check is built" with nobody building it. Dan: "Too many
// words, too much backtracking." (Taste ev6kzw4zvb1dqgbkei22 and nq5kcwfa12o99zzrmps3.)
//
// It reads the last text the session is about to leave on screen and refuses the turn end (decision=block,
// so the model must keep going) when that text:
//   reply_too_long    has more than 15 non-blank prose lines before "Needed from you" (fenced blocks excluded;
//                     the same rule as promise-gate's reply_too_long on the process-before-building branch)
//   verdict_reversed  states success in its first paragraph and reports a failed check further down
//   idle_status_turn  is nothing but a wait or status line ("still running", "I'll pick up when", "nothing
//                     has changed")
//   unowned_future    promises work for later ("when the check is built", "once X lands"), or ends an error
//                     analysis whose Prevention is a card note, request or brief, without a session setup
//                     block for Dan to open and without naming a session already running
//
// One file, no dependencies, Node only, so an app copies it as is and it runs on Windows too.
// Blocks at most MAX_BLOCKS times per turn, so it cannot trap a session. Fails open on any error.
// Every decision is logged as an "ok" or "BLOCK <check>" line.
// Source: isleofdan/claude-config, hooks/reply-guard/. Copies in app repos are not edited by hand.

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

export const MAX_PROSE_LINES = 15;
const MAX_BLOCKS = 2;
const STATE_DIR = process.env.REPLY_GUARD_STATE || path.join(os.homedir(), ".claude", "state");
const LOG = process.env.REPLY_GUARD_LOG || path.join(STATE_DIR, "reply-guard.log");

const FENCE = /```[\s\S]*?(```|$)/g;
const NEEDED = /^\s*(#+\s*)?(\*\*)?\s*needed from you\b/im;

function prose(reply) {
  const noFence = (reply || "").replace(FENCE, "");
  const m = NEEDED.exec(noFence);
  return { before: m ? noFence.slice(0, m.index) : noFence, after: m ? noFence.slice(m.index) : "" };
}

function paragraphs(text) {
  return text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
}

export function replyTooLong(reply) {
  const lines = prose(reply).before.split("\n").filter((l) => l.trim());
  if (lines.length <= MAX_PROSE_LINES) return null;
  return `reply_too_long: this reply runs to ${lines.length} lines before Needed from you (limit ${MAX_PROSE_LINES}). ` +
    `Dan, 29 Nov 2026: "Too many words, too much backtracking." Lead with the verdict in one or two plain sentences, ` +
    `keep what he must know to a few lines, and put the rest in a file or the field report.`;
}

const SUCCESS = /\b(it'?s live|is live|now live|went live|deployed|shipped|merged|is done|all done|works|is working|passed|all green|tests? (are )?green|fixed|ready to use)\b|✅/i;
const FAILURE = /\b(did ?n[o']t pass|does ?n[o']t pass|not pass(ed)?|failed|failing|fails|did ?n[o']t work|does ?n[o']t work|is broken|broke|red\b|refused)\b|❌/i;

export function verdictReversed(reply) {
  const paras = paragraphs(prose(reply).before);
  if (paras.length < 2) return null;
  const first = paras[0];
  if (!SUCCESS.test(first) || FAILURE.test(first)) return null;
  const later = paras.slice(1).find((p) => FAILURE.test(p));
  if (!later) return null;
  return `verdict_reversed: the first paragraph says it worked ("${first.match(SUCCESS)[0]}"), and a later one says ` +
    `"${later.match(FAILURE)[0]}". Dan, 29 Nov 2026: "You're making me do it to figure out what's what." Put the ` +
    `failed check in the first line and state the verdict once: what works, what does not, what happens next.`;
}

const STATUS = /\b(still (running|waiting|working|going|in progress|building|deploying)|i'?ll (pick (it |this )?up|check back|report back|let you know|come back)|(nothing|no(thing)?) (has )?changed|no change( yet)?|waiting (on|for)|not (done|finished) yet|in progress)\b/i;
const MAX_STATUS_WORDS = 40;

export function idleStatusTurn(reply) {
  const text = (reply || "").trim();
  if (!text) return null;
  const words = text.split(/\s+/).length;
  const lines = text.split("\n").filter((l) => l.trim()).length;
  if (words > MAX_STATUS_WORDS || lines > 3 || !STATUS.test(text)) return null;
  return `idle_status_turn: this turn would end on a bare status line ("${text.match(STATUS)[0]}"). Dan does not ` +
    `need a line per wait. Wait on the job in this turn and reply once there is a result. (Ending with no ` +
    `text works only where the app does not then ask for a visible reply.)`;
}

const PROMISE = /\b(when|once|after|as soon as) (the |a |this |that |your |our )?[\w'-]+( [\w'-]+){0,4} (is|are|gets?|has been|have been) (built|ready|done|merged|fixed|in place|live|written|shipped|added)\b|\bonce [\w'-]+( [\w'-]+){0,4} (lands|ships|merges)\b/i;
const PREVENTION = /^\s*(\*\*)?\s*prevention\b[^\n]*\b(card|note|request|brief|ticket|issue|log)\b/im;
const SETUP_BLOCK = /^\s*(cloud session|linux machine session|laptop session)\s*$/im;
const RUNNING_SESSION = /\bsession\b[^\n.]{0,80}\b(is|already) (running|open|building|working on)\b|\b(already|now) running\b[^\n.]{0,60}\bsession\b/i;

export function unownedFuture(reply) {
  const text = (reply || "").replace(FENCE, ""); // a promise inside a paste block is the next session's, not this one's
  const full = reply || "";
  const hit = text.match(PROMISE) || text.match(PREVENTION);
  if (!hit) return null;
  if (SETUP_BLOCK.test(full) || RUNNING_SESSION.test(full)) return null;
  return `unowned_future: "${hit[0].trim()}" promises work nobody is doing. Dan, 29 Nov 2026: "What do you mean ` +
    `when the check is built? Is it building? … What do I need to do next?" Either do it now, or give the setup ` +
    `block (surface, repository, permission mode, order) and paste line of the session Dan opens to build it, ` +
    `or name the session already running it.`;
}

// Words Dan is to type, reply, send or paste, given in quotes or inline code instead of a fenced block (the copy
// button). Taste azxfbwouwp9lt6jhny8n, critical, instances 26 Oct to 29 Nov 2026; Dan, 29 Nov: "Why aren't you
// giving me a fence code block with the copy button like you're supposed to?"
const TYPED_INLINE = /\b(type|typed|reply|replying|say|send|enter|paste)\b[^.\n]{0,40}?(:\s*)?("[^"\n]{2,120}"|“[^”\n]{2,120}”|`[^`\n]{2,120}`)/i;
const TYPE_THEN_LINE = /\b(type|reply|send|paste|enter)( exactly| this| back)?:\s*\n\s*`[^`\n]+`\s*$/im;

export function typedLineNotFenced(reply) {
  const text = (reply || "").replace(FENCE, "");
  const m = text.match(TYPE_THEN_LINE) || text.match(TYPED_INLINE);
  if (!m) return null;
  return `typed_line_not_fenced: words for Dan to type are given inline (${m[0].trim().slice(0, 80)}). Dan wants ` +
    "the copy button: put the exact words alone in a fenced code block, in this message.";
}

// A reply about work in flight (checks, pull requests, deploys, waits) whose first line does not say plainly
// whether it is done. Taste g0wxg8kjm7ho288ujjzp (its named enforcer, never built until now) and
// ev6kzw4zvb1dqgbkei22. Dan, 29 Nov 2026: "Too many words without stating plainly whether you're just fucking
// done or not."
const STATUS_TOPIC = /\b(still running|running|in progress|pull requests?|checks? (are|is|have|has)|merg(e|ed|ing)|deploy(ed|ing)?|passed|failed|waiting)\b/i;
const VERDICT_FIRST = /^\s*(\*\*)?\s*(FINAL|NOT FINAL|done|not done|not yet done|finished|not finished)\b/i;

export function verdictNotFirst(reply) {
  const text = (reply || "").trim();
  if (!text || !STATUS_TOPIC.test(prose(text).before)) return null;
  const first = text.split("\n").find((l) => l.trim()) || "";
  if (VERDICT_FIRST.test(first)) return null;
  return `verdict_not_first: this reply is about work in flight ("${text.match(STATUS_TOPIC)[0]}") and its first ` +
    `line does not say whether it is done. Start with "Done." or "Not done:" and what is left, in plain words, ` +
    `then at most a few lines.`;
}

export const CHECKS = [
  ["reply_too_long", replyTooLong],
  ["verdict_reversed", verdictReversed],
  ["idle_status_turn", idleStatusTurn],
  ["unowned_future", unownedFuture],
  ["typed_line_not_fenced", typedLineNotFenced],
  ["verdict_not_first", verdictNotFirst],
];

export function findings(reply) {
  const out = [];
  for (const [name, fn] of CHECKS) {
    const r = fn(reply);
    if (r) out.push([name, r]);
  }
  return out;
}

// The text the turn leaves on screen: assistant text after the last user entry (a human message or a tool result).
export function finalText(entries) {
  const parts = [];
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (e.type === "user") break;
    if (e.type !== "assistant") continue;
    const c = e.message && e.message.content;
    if (typeof c === "string") parts.unshift(c);
    else if (Array.isArray(c)) {
      const t = c.filter((b) => b && b.type === "text").map((b) => b.text).join("\n");
      if (t) parts.unshift(t);
    }
  }
  return parts.join("\n").trim();
}

// The id of the turn: the last human message (not a tool result), so the block count resets each turn.
function turnKey(entries, session) {
  for (let i = entries.length - 1; i >= 0; i--) {
    const e = entries[i];
    if (e.type !== "user") continue;
    const c = e.message && e.message.content;
    const isToolResult = Array.isArray(c) && c.some((b) => b && b.type === "tool_result");
    if (!isToolResult) return `${session}:${e.uuid || i}`;
  }
  return `${session}:none`;
}

function version() {
  try {
    return crypto.createHash("sha256").update(fs.readFileSync(fileURLToPath(import.meta.url))).digest("hex").slice(0, 8);
  } catch {
    return "unknown";
  }
}

function log(line) {
  try {
    fs.mkdirSync(path.dirname(LOG), { recursive: true });
    fs.appendFileSync(LOG, `${new Date().toISOString()} v${version()} ${line}\n`);
  } catch {}
}

export function run(input) {
  const entries = fs.readFileSync(input.transcript_path, "utf8").split("\n").filter(Boolean).map((l) => {
    try { return JSON.parse(l); } catch { return {}; }
  });
  const reply = finalText(entries);
  const found = findings(reply);
  const session = input.session_id || "unknown";
  if (!found.length) {
    log(`ok ${session}`);
    return null;
  }
  const stateFile = path.join(STATE_DIR, "reply-guard.json");
  let state = {};
  try { state = JSON.parse(fs.readFileSync(stateFile, "utf8")); } catch {}
  const key = turnKey(entries, session);
  const names = found.map((f) => f[0]).join(",");
  if ((state[key] || 0) >= MAX_BLOCKS) {
    log(`VALVE ${session} ${names} (block limit reached; turn allowed to end)`);
    return null;
  }
  state[key] = (state[key] || 0) + 1;
  try {
    fs.mkdirSync(STATE_DIR, { recursive: true });
    fs.writeFileSync(stateFile, JSON.stringify(state));
  } catch {}
  log(`BLOCK ${names} ${session}`);
  return { decision: "block", reason: "reply-guard refused this reply. " + found.map((f) => f[1]).join("\n\n") };
}

async function main() {
  try {
    let raw = "";
    for await (const chunk of process.stdin) raw += chunk;
    const out = run(JSON.parse(raw || "{}"));
    if (out) process.stdout.write(JSON.stringify(out));
  } catch (e) {
    log(`error ${String(e && e.message).slice(0, 160)} (failed open)`);
  }
  process.exit(0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
