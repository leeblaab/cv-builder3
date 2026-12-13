import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { createSerialTaskQueue } from "./serialTaskQueue";

describe("createSerialTaskQueue", () => {
  it("executes writes in submission order even when an earlier write is slow", async () => {
    const queue = createSerialTaskQueue();
    const events: string[] = [];
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => { releaseFirst = resolve; });

    const first = queue.enqueue(async () => {
      events.push("first-start");
      await firstGate;
      events.push("first-end");
      return 1;
    });
    const second = queue.enqueue(async () => {
      events.push("second");
      return 2;
    });

    await Promise.resolve();
    assert.deepEqual(events, ["first-start"]);
    releaseFirst();
    assert.deepEqual(await Promise.all([first, second]), [1, 2]);
    assert.deepEqual(events, ["first-start", "first-end", "second"]);
  });

  it("continues processing after a failed task", async () => {
    const queue = createSerialTaskQueue();
    const events: string[] = [];
    const failed = queue.enqueue(async () => {
      events.push("failed");
      throw new Error("network failure");
    });
    const recovered = queue.enqueue(async () => {
      events.push("recovered");
      return "saved";
    });

    await assert.rejects(failed, /network failure/);
    assert.equal(await recovered, "saved");
    assert.deepEqual(events, ["failed", "recovered"]);
  });
});
