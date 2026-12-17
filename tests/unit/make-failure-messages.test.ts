import { describe, expect, it } from "vitest";
import { MESSAGES } from "@/lib/shared/messages";

// STR-6: the two make-failure messages, word for word from docs/prd.md REQ-11 AC1 and AC2.

describe("make failure messages", () => {
  it("server error: REQ-11 AC2", () => {
    expect(MESSAGES.makeFailed).toBe("We couldn't make your song this time. Your notes are still here — try again.");
  });

  it("no answer or offline: REQ-11 AC1", () => {
    expect(MESSAGES.offline).toBe("We can't reach the server. Check your connection and try again.");
  });

  it("the button reads Try again", () => {
    expect(MESSAGES.tryAgain).toBe("Try again");
  });
});
