import { describe, expect, it } from "vitest";
import { SongError } from "@/lib/shared/errors";
import { checkTakeaways } from "@/lib/songs/takeaways";

// REQ-4: 3 to 5 takeaways, each one plain sentence of at most 120 characters, none repeated.

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (error) {
    if (error instanceof SongError) return error.code;
    throw error;
  }
  return undefined;
}

const three = ["The beta moves to Feb 3.", "Priya owns the checklist.", "Support gets a shared inbox."];

describe("checkTakeaways", () => {
  it("accepts 3, 4 and 5 takeaways and returns them trimmed", () => {
    expect(checkTakeaways({ takeaways: three })).toEqual(three);
    expect(checkTakeaways({ takeaways: [...three, "Dark mode is cut."] })).toHaveLength(4);
    expect(checkTakeaways({ takeaways: [...three, "Dark mode is cut.", "Next sync is Tuesday."] })).toHaveLength(5);
    expect(checkTakeaways({ takeaways: three.map((t) => `  ${t} `) })).toEqual(three);
  });

  it("accepts a takeaway of exactly 120 characters", () => {
    const edge = `${"a".repeat(119)}.`;
    expect(checkTakeaways({ takeaways: [edge, ...three.slice(1)] })[0]).toHaveLength(120);
  });

  it("gives no_takeaways for fewer than 3", () => {
    expect(codeOf(() => checkTakeaways({ takeaways: three.slice(0, 2) }))).toBe("no_takeaways");
    expect(codeOf(() => checkTakeaways({ takeaways: [] }))).toBe("no_takeaways");
  });

  it("rejects 6 takeaways", () => {
    const six = [...three, "Dark mode is cut.", "Next sync is Tuesday.", "Coffee machine is fixed."];
    expect(codeOf(() => checkTakeaways({ takeaways: six }))).toBe("takeaways_invalid");
  });

  it("rejects a takeaway over 120 characters", () => {
    const long = `${"a".repeat(120)}.`;
    expect(codeOf(() => checkTakeaways({ takeaways: [long, ...three.slice(1)] }))).toBe("takeaways_invalid");
  });

  it("rejects two identical takeaways, ignoring case, spacing and the final full stop", () => {
    expect(codeOf(() => checkTakeaways({ takeaways: [three[0], three[0], three[1]] }))).toBe("takeaways_invalid");
    expect(
      codeOf(() => checkTakeaways({ takeaways: ["The beta moves to Feb 3.", "the beta  moves to feb 3", three[1]] })),
    ).toBe("takeaways_invalid");
  });

  it("rejects empty takeaways, line breaks and replies of the wrong shape", () => {
    expect(codeOf(() => checkTakeaways({ takeaways: ["", ...three.slice(1)] }))).toBe("takeaways_invalid");
    expect(codeOf(() => checkTakeaways({ takeaways: ["Two\nlines.", ...three.slice(1)] }))).toBe("takeaways_invalid");
    expect(codeOf(() => checkTakeaways("The beta moves."))).toBe("takeaways_invalid");
    expect(codeOf(() => checkTakeaways({ takeaways: [1, 2, 3] }))).toBe("takeaways_invalid");
    expect(codeOf(() => checkTakeaways(null))).toBe("takeaways_invalid");
  });
});
