import { describe, expect, it } from "vitest";
import { resolvePhases, runningPhase } from "../../src/utils/timer";

const focus = runningPhase("focus", 60_000, 1_000, 0);

describe("resolvePhases", () => {
  it("leaves an unfinished phase alone", () => {
    expect(resolvePhases(focus, 1, 60_999).ended).toHaveLength(0);
  });

  it("starts the break where the focus ended", () => {
    const { timer } = resolvePhases(focus, 1, 70_000);

    expect(timer).toMatchObject({
      status: "running",
      phase: "break",
      startedAt: 61_000,
      cycle: 1,
    });
  });

  it("goes idle when both phases are long over", () => {
    const { timer, ended } = resolvePhases(focus, 1, 500_000);

    expect(timer).toMatchObject({ status: "idle", phase: "focus", cycle: 1 });
    expect(ended.map((change) => change.endedPhase)).toEqual([
      "focus",
      "break",
    ]);
  });
});
