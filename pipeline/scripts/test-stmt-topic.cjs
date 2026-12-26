const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { JSDOM } = require("jsdom");
const { buildBoard } = require("./test-allied-board.cjs");
const { output, data } = buildBoard();
const dom = new JSDOM(output, { runScripts: "dangerously", url: "https://ptjoin.com/#stmt" });
const doc = dom.window.document;
const shown = () => Array.from(doc.querySelectorAll("#center [data-lb]"), (a) => data.stmts[+a.dataset.lb]);
const press = (sel) => doc.querySelector(sel).click();
const topics = Array.from(doc.querySelectorAll("[data-stmt-topic]"), (b) => b.dataset.stmtTopic);
assert.deepEqual(topics, ["관리급여", "의료기사법"]);
assert.equal(shown().length, data.stmts.length, "no topic selected shows every statement");
for (const topic of topics) {
  const button = `[data-stmt-topic="${topic}"]`;
  const expected = data.stmts.filter((s) => s.topic === topic).length;
  assert.ok(expected > 0, topic + " has statements");
  press(button);
  assert.equal(shown().length, expected);
  assert.ok(shown().every((s) => s.topic === topic), topic + " shows only its own statements");
  assert.equal(doc.querySelector(button).getAttribute("aria-pressed"), "true");
}
const newest = shown()[0];
press('[data-sort="stmt"]');
assert.ok(shown().every((s) => s.topic === "의료기사법"), "sorting keeps the topic");
assert.notEqual(shown()[0], newest, "sorting still reverses the list");
const first = shown()[0];
press("#center [data-lb]");
assert.deepEqual(
  Array.from(doc.querySelectorAll("#lb img"), (i) => i.getAttribute("src")),
  Array.from(first.pages),
  "the opened statement matches the row",
);
press('[data-stmt-topic="의료기사법"]');
assert.equal(shown().length, data.stmts.length, "pressing the active topic again shows all");
for (const s of data.stmts) {
  assert.ok(topics.includes(s.topic), s.org + " has a known topic");
  for (const p of s.pages) assert.ok(fs.existsSync(path.join(__dirname, "../..", p)), p + " exists");
}
dom.window.close();
console.log("statement topics: filter, sort, viewer and image files passed");
