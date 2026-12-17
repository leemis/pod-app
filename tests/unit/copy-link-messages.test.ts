import { describe, expect, it } from "vitest";
import { MESSAGES } from "../../lib/shared/messages";

// STR-7: the Copy link words, word for word from docs/prd.md REQ-9 (rule 28).
describe("Copy link messages", () => {
  it("the toast says 'Link copied' (REQ-9 AC1)", () => {
    expect(MESSAGES.linkCopied).toBe("Link copied");
  });

  it("the fallback field says 'Copy this link to share your song.' (REQ-9 AC2)", () => {
    expect(MESSAGES.copyBlocked).toBe("Copy this link to share your song.");
  });
});
