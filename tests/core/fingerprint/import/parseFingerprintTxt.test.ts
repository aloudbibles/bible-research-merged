import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseFingerprintTxt } from "../../../../src/core/fingerprint/import/parseFingerprintTxt";

function fixture(name: string): Uint8Array {
  return new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
}

describe("parseFingerprintTxt", () => {
  it("parses BOM, CRLF, Markdown field names, escaped underscores and unknown extensions", () => {
    const bytes = new TextEncoder().encode(`\uFEFF${new TextDecoder().decode(fixture("markdown.txt")).replace(/\n/gu, "\r\n")}`);
    const parsed = parseFingerprintTxt({
      sourceId: "markdown",
      path: "fixtures/markdown.txt",
      bytes,
    });

    expect(parsed.chapters).toHaveLength(1);
    expect(parsed.chapters[0]).toMatchObject({
      bookCode: "Gen",
      chapter: 1,
      statusField: { normalizedValue: "COMPLETED" },
      summaryField: { normalizedValue: "Synthetic creation summary." },
    });
    expect(parsed.chapters[0]?.steps[0]?.requiredFields.BOUNDED_FIDELITY_CHECK.normalizedValue)
      .toBe("PASS | Synthetic self-check");
    expect(parsed.chapters[0]?.steps[0]?.unrecognizedFields[0]?.normalizedFieldName)
      .toBe("extraObservation");
    expect(parsed.diagnostics.map(({ code }) => code)).toContain("UNKNOWN_FIELD");
  });

  it("accepts plain-text chapters and HTML line breaks", () => {
    const parsed = parseFingerprintTxt({
      sourceId: "plain",
      path: "fixtures/plain.txt",
      bytes: fixture("plain.txt"),
    });
    expect(parsed.chapters).toHaveLength(1);
    expect(parsed.chapters[0]?.passageField?.normalizedValue).toBe("Genesis 1");
    expect(parsed.chapters[0]?.steps[0]?.requiredFields.sourceSummary.normalizedValue)
      .toBe("First line\ncontinued line");
    expect(parsed.diagnostics.some(({ severity }) => severity === "ERROR")).toBe(false);
  });

  it("rejects malformed UTF-8, duplicate required fields and non-contiguous Steps", () => {
    const invalidEncoding = parseFingerprintTxt({
      sourceId: "invalid-utf8",
      path: "invalid.txt",
      bytes: new Uint8Array([0xc3, 0x28]),
    });
    expect(invalidEncoding.diagnostics[0]?.code).toBe("UNSUPPORTED_ENCODING");

    const source = new TextDecoder().decode(fixture("plain.txt"))
      .replace("sourceSummary: First line<br>continued line", "sourceSummary: First line\nsourceSummary: duplicate")
      .replace("actorRole: God", "actorRole:")
      .replace("S01", "S02");
    const malformed = parseFingerprintTxt({
      sourceId: "malformed",
      path: "malformed.txt",
      bytes: new TextEncoder().encode(source),
    });
    expect(malformed.diagnostics.map(({ code }) => code)).toContain("REQUIRED_FIELD_DUPLICATE");
    expect(malformed.diagnostics.map(({ code }) => code)).toContain("REQUIRED_FIELD_MISSING");
    expect(malformed.diagnostics.map(({ code }) => code)).toContain("STEP_SEQUENCE_INVALID");

    const unsupportedHtml = parseFingerprintTxt({
      sourceId: "unsupported-html",
      path: "unsupported-html.txt",
      bytes: new TextEncoder().encode(new TextDecoder().decode(fixture("plain.txt")).replace(
        "sourceSummary: First line<br>continued line",
        "sourceSummary: First <span>line</span>",
      )),
    });
    expect(unsupportedHtml.diagnostics.map(({ code }) => code)).toContain("UNSUPPORTED_HTML_TAG");
  });
});
