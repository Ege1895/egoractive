import assert from "node:assert/strict";
import test from "node:test";

import { NamedJob, runJobPhases } from "./run-jobs";

function recordingJob(name: string, log: string[], error?: Error): NamedJob {
  return {
    name,
    run: async () => {
      log.push(`${name}:start`);
      await new Promise((resolve) => setImmediate(resolve));
      if (error) throw error;
      log.push(`${name}:end`);
    },
  };
}

test("a phase finishes completely before the next one starts", async () => {
  const log: string[] = [];
  await runJobPhases([[recordingJob("a", log)], [recordingJob("b", log)]]);
  assert.deepEqual(log, ["a:start", "a:end", "b:start", "b:end"]);
});

test("a failing job stops neither its siblings nor later phases, and is reported", async () => {
  const log: string[] = [];
  const failing = recordingJob("bad", log, new Error("boom"));
  await assert.rejects(runJobPhases([[failing, recordingJob("sibling", log)], [recordingJob("later", log)]]), {
    message: "Hata veren işler: bad",
  });
  assert.ok(log.includes("sibling:end"));
  assert.ok(log.includes("later:end"));
});

test("empty phases are fine", async () => {
  await runJobPhases([[], []]);
});
