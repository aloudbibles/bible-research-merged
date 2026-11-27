function quoteJcsString(value: string): string {
  return JSON.stringify(value)
    .replace(/\u2028/gu, "\\u2028")
    .replace(/\u2029/gu, "\\u2029");
}

function rfc8785Number(value: number): string {
  if (value === 0) return "0";
  if (!Number.isFinite(value)) throw new Error("RFC8785 rejects non-finite numbers");
  const text = value.toString();
  if (!/[eE]/u.test(text)) {
    return text;
  }
  const [coefficient, exponentText] = text.toLowerCase().split("e");
  const exponent = Number(exponentText);
  if (exponentText!.startsWith("+")) {
    return `${coefficient}e${exponent}`;
  }
  return `${coefficient}e${exponent}`;
}

export function rfc8785Serialize(value: unknown): string {
  if (value === null) return "null";
  switch (typeof value) {
    case "string": return quoteJcsString(value);
    case "boolean": return value ? "true" : "false";
    case "number": return rfc8785Number(value);
    case "object": {
      if (Array.isArray(value)) {
        return `[${value.map((item) =>
          rfc8785Serialize(item)).join(",")}]`;
      }
      const record = value as Record<string, unknown>;
      const keys = Object.keys(record).sort();
      return `{${keys.map((key) =>
        `${quoteJcsString(key)}:${rfc8785Serialize(record[key])}`).join(",")}}`;
    }
    default:
      throw new Error(`RFC8785 rejects ${typeof value}`);
  }
}
