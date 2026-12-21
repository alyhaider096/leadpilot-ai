import { cleanReplyText, GroundedDraftingService, relevantFacts } from "./grounded-drafting.service";

describe("Thread-grounded drafting", () => {
  const booking = "We build appointment request forms and connect them to existing booking calendars.";
  const agency = "We build booking automation for dental marketing agencies.";
  const received = "Could you explain your booking features?";

  it("removes quoted material and selects relevant facts without assuming an agency partnership", () => {
    expect(cleanReplyText("<div>" + received + "</div><blockquote>Unrelated quoted text</blockquote>")).toBe(received);
    expect(cleanReplyText(received + "\n\nOn Monday, Someone wrote:\n> quoted message")).toBe(received);
    expect(relevantFacts(agency + "\n" + booking, received)).toEqual([booking]);
  });

  it("uses stored facts in a local draft and never renders freeform model claims", async () => {
    const model = { generateJson: jest.fn().mockResolvedValue({ fact: 0, tone: "warm" }) };
    const db = { businessProfile: { findUnique: async () => ({ draftProvider: "ollama", knowledgeNotes: agency + "\n" + booking }) } };
    const service = new GroundedDraftingService(db as never, model as never, {} as never);
    const result = await service.reply("workspace", { original: "Earlier untrusted thread", inbound: received, subject: "Booking question" });
    expect(result.body).toContain(booking);
    expect(result.body).not.toContain(agency);
    expect(result.provider).toBe("ollama");
  });

  it("uses only the workspace key when OpenAI is selected", async () => {
    const keys = { resolve: jest.fn().mockResolvedValue({ apiKey: "test-byok", model: "gpt-4o-mini" }) };
    const db = { businessProfile: { findUnique: async () => ({ draftProvider: "openai", knowledgeNotes: booking }) } };
    const mock = jest.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ status: "completed",
      output: [{ content: [{ type: "output_text", text: JSON.stringify({ fact: 0, tone: "direct" }) }] }] })));
    try {
      const service = new GroundedDraftingService(db as never, {} as never, keys as never);
      const result = await service.reply("workspace", { original: "Original", inbound: received, subject: "Question" });
      expect(keys.resolve).toHaveBeenCalledWith("workspace", "openai", true);
      expect(result).toMatchObject({ provider: "openai", grounded: true });
      const request = JSON.parse(mock.mock.calls[0][1]!.body as string);
      expect(request.store).toBe(false);
    } finally { mock.mockRestore(); }
  });
});
