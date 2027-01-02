import { describe, expect, it } from "vitest";
import {
  idleTimer,
  minutesToMs,
  resolvePhases,
  runningPhase,
} from "../../src/utils/timer.js";

const focus = () => runningPhase("focus", minutesToMs(25), 0, 0);

describe("resolvePhases", () => {
  it("keeps a running phase that is not over", () => {
    const { timer, ended } = resolvePhases(focus(), 5, minutesToMs(10));

    expect(timer).toEqual(focus());
    expect(ended).toHaveLength(0);
  });

  it("starts the break when focus ends", () => {
    const { timer, ended } = resolvePhases(focus(), 5, minutesToMs(25));

    expect(timer).toEqual(
      runningPhase("break", minutesToMs(5), minutesToMs(25), 1),
    );
    expect(ended).toMatchObject([{ endedPhase: "focus", nextPhase: "break" }]);
  });

  it("goes idle when focus and break are both over", () => {
    const { timer, ended } = resolvePhases(focus(), 5, minutesToMs(40));

    expect(timer).toEqual(idleTimer(1));
    expect(ended).toHaveLength(2);
  });
});
