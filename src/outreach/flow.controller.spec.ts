jest.mock("./lead-review.graph", () => ({ runLeadReview: jest.fn() }));
jest.mock("../agents/email-verification.agent", () => ({
  EmailVerificationAgent: class {},
}));
import { FlowController } from "./flow.controller";
describe("Reviewed Zoho dispatch", () => {
  const req = { auth: { userId: "u", organizationId: "org" }, headers: {} };
  const email = {
    recipient: "user@example.org",
    subject: "Test",
    body: "Test message for review",
  };
  const send = {
    kind: "send",
    ...email,
    sender: "sender@example.org",
    approved: true,
  };
  function setup() {
    const lead = {
      findFirst: jest
        .fn()
        .mockResolvedValue({
          status: "APPROVED",
          flow: { ...email, state: "DRAFT", updatedAt: new Date() },
        }),
      update: jest.fn(),
    };
    const leadFlow = {
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
      update: jest.fn(),
    };
    const mailbox = {
      status: async () => ({
        connection: { provider: "zoho", email: send.sender },
      }),
      sendZoho: jest.fn(),
    };
    const api = new FlowController(
      { lead, leadFlow, suppressedRecipient: {findUnique: async () => null} } as never,
      {} as never,
      mailbox as never,
      {} as never,
      { run: async () => ({ valid: true }) } as never,
      {} as never,
      {} as never,
    );
    return { api, mailbox, lead, leadFlow };
  }
  it("rejects unapproved and edited drafts", async () => {
    const { api, mailbox } = setup();
    for (const change of [
      { approved: false },
      { subject: "Changed" },
      { recipient: "other@example.org" },
    ])
      await expect(api.run(req, "a", { ...send, ...change })).rejects.toThrow();
    expect(mailbox.sendZoho).not.toHaveBeenCalled();
  });
  it("claims a draft once and marks the company contacted after acceptance", async () => {
    const { api, mailbox, lead, leadFlow } = setup();
    leadFlow.updateMany
      .mockResolvedValueOnce({ count: 1 })
      .mockResolvedValueOnce({ count: 0 });
    await api.run(req, "a", send);
    await expect(api.run(req, "a", send)).rejects.toThrow();
    expect(mailbox.sendZoho).toHaveBeenCalledTimes(1);
    expect(lead.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "a", organizationId: "org" },
        data: expect.objectContaining({ status: "CONTACTED" }),
      }),
    );
  });
  it("locks uncertain outcomes without advancing the funnel", async () => {
    const { api, mailbox, lead, leadFlow } = setup();
    mailbox.sendZoho.mockRejectedValue(new Error("timeout"));
    await expect(api.run(req, "a", send)).rejects.toThrow("Check Zoho");
    expect(leadFlow.update).toHaveBeenCalledWith({
      where: { leadId: "a" },
      data: { state: "UNKNOWN" },
    });
    expect(lead.update).not.toHaveBeenCalled();
  });
});
