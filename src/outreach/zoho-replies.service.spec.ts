import { isMatchedReply, replyIntent } from "./zoho-replies.service";

describe("Zoho unattended reply safeguards", () => {
  const mailId = "<sent@example.com>";

  it("requires the exact original internet message ID", () => {
    expect(isMatchedReply({ "In-Reply-To": [mailId] }, mailId)).toBe(true);
    expect(isMatchedReply({ References: [mailId] }, mailId)).toBe(false);
    expect(isMatchedReply({ "In-Reply-To": ["<other@example.com>"] }, mailId)).toBe(false);
  });

  it("skips bulk messages, vacation replies and list threads", () => {
    const matched = { "In-Reply-To": [mailId] };
    expect(isMatchedReply({ ...matched, "Auto-Submitted": ["auto-replied"] }, mailId)).toBe(false);
    expect(isMatchedReply({ ...matched, Precedence: ["bulk"] }, mailId)).toBe(false);
    expect(isMatchedReply({ ...matched, "List-Id": ["<list.example.com>"] }, mailId)).toBe(false);
  });

  it("only acknowledges clear interest and gives opt-outs priority", () => {
    expect(replyIntent("Yes, we are interested!")).toBe("interested");
    expect(replyIntent("We are interested but can you send pricing?")).toBe("needs review");
    expect(replyIntent("Not interested, please unsubscribe.")).toBe("opt-out");
  });
});
