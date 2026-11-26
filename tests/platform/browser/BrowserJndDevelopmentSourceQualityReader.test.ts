import { describe, expect, it } from "vitest";
import { BrowserJndDevelopmentSourceQualityReader } from "../../../src/platform/browser/BrowserJndDevelopmentSourceQualityReader.js";

const validReport = {
  format: "BibleResearchScriptureSourceQuality",
  version: 1,
  workCode: "JND",
  status: "QUARANTINED_FOR_REVIEW",
  productEligible: false,
  developmentDisplayEligible: true,
  issues: Array.from({ length: 9 }, () => ({ kind: "EMPTY_VERSE" })),
};

function response(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), { status });
}

describe("BrowserJndDevelopmentSourceQualityReader", () => {
  it("preserves the reviewed quarantine and development-only status", async () => {
    const reader = new BrowserJndDevelopmentSourceQualityReader(async () =>
      response(validReport));
    await expect(reader.read()).resolves.toEqual({
      status: "QUARANTINED_FOR_REVIEW",
      productEligible: false,
      developmentDisplayEligible: true,
      issueCount: 9,
    });
  });

  it("calls the fetch capability with its global receiver", async () => {
    let receiver: unknown;
    const request = function (this: unknown): Promise<Response> {
      receiver = this;
      return Promise.resolve(response(validReport));
    };
    const reader = new BrowserJndDevelopmentSourceQualityReader(request);

    await reader.read();

    expect(receiver).toBe(globalThis);
  });

  it("rejects a report that changes eligibility or issue type", async () => {
    const reader = new BrowserJndDevelopmentSourceQualityReader(async () =>
      response({
        ...validReport,
        productEligible: true,
      }));
    await expect(reader.read()).rejects.toThrow("JND source quality identity mismatch.");
  });

  it("surfaces an unavailable quality report as a read failure", async () => {
    const reader = new BrowserJndDevelopmentSourceQualityReader(async () =>
      response({}, 404));
    await expect(reader.read()).rejects.toThrow("JND source quality is unavailable.");
  });
});
