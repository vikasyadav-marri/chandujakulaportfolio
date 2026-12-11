/**
 * JsonViewer security tests.
 *
 * The viewer renders server-controlled MCP tool output. These tests prove
 * that malicious-looking content (script tags, event handlers, entities,
 * escaped sequences, Unicode) is displayed as inert text — no HTML element
 * is ever created from response content.
 */

// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from "vitest";
import { render } from "@testing-library/react";
import { tokenizeJson } from "../components/jsonTokens.ts";
import { JsonViewer } from "../components/JsonViewer.tsx";

// jsdom does not implement matchMedia (framer-motion needs it when components
// using motion hooks are rendered) — stub it before rendering.
beforeAll(() => {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }),
  });
});

describe("tokenizeJson", () => {
  it("preserves exact text content of a normal JSON document", () => {
    const input = '{\n  "name": "Chandu",\n  "active": true,\n  "score": 92.5,\n  "missing": null\n}';
    const tokens = tokenizeJson(input);
    expect(tokens.map((t) => t.text).join("")).toBe(input);
  });

  it("preserves quotes, backslashes and escaped sequences verbatim", () => {
    const input = '{"path": "C:\\\\Users\\\\chandu", "quote": "say \\"hi\\"", "escaped": "a\\nb"}';
    const tokens = tokenizeJson(input);
    expect(tokens.map((t) => t.text).join("")).toBe(input);
    const pathToken = tokens.find((t) => t.text.includes("C:"));
    expect(pathToken?.text).toBe('"C:\\\\Users\\\\chandu"');
  });

  it("Preserves ampersands, angle brackets and HTML entities as text", () => {
    const input = '{"html": "a & b < c > d &amp; &lt;"}';
    const tokens = tokenizeJson(input);
    expect(tokens.map((t) => t.text).join("")).toBe(input);
  });

  it("Preserves Unicode, newlines and CJK characters", () => {
    const input = '{"greeting": "héllo 世界 🚀", "lines": "one\\ntwo"}';
    const tokens = tokenizeJson(input);
    expect(tokens.map((t) => t.text).join("")).toBe(input);
  });

  it("classifies numbers, booleans and null", () => {
    const tokens = tokenizeJson('{"n": -42, "f": 3.14, "t": true, "f2": false, "z": null}');
    const byText = (s: string) => tokens.find((t) => t.text === s)?.type;
    expect(byText("-42")).toBe("number");
    expect(byText("3.14")).toBe("number");
    expect(byText("true")).toBe("boolean");
    expect(byText("false")).toBe("boolean");
    expect(byText("null")).toBe("null");
  });

  it("distinguishes keys from string values", () => {
    const tokens = tokenizeJson('{"key": "value"}');
    expect(tokens[1].type).toBe("key");
    expect(tokens[1].text).toBe('"key"');
    expect(tokens[4].type).toBe("string");
    expect(tokens[4].text).toBe('"value"');
  });

  it("handles nested objects and arrays", () => {
    const input = '{"outer": {"inner": [1, 2, {"deep": "x"}]}}';
    const tokens = tokenizeJson(input);
    expect(tokens.map((t) => t.text).join("")).toBe(input);
    expect(tokens.filter((t) => t.type === "key").map((t) => t.text)).toEqual([
      '"outer"',
      '"inner"',
      '"deep"',
    ]);
  });

  it("handles an escaped quote inside a string without ending it early", () => {
    // The string contains \" — a naive tokenizer would end the string at the
    // first \" and misclassify the rest.
    const input = '{"msg": "she said \\"bye\\""}';
    const tokens = tokenizeJson(input);
    expect(tokens.map((t) => t.text).join("")).toBe(input);
    expect(tokens.some((t) => t.text === '"she said \\"bye\\""')).toBe(true);
  });

  it("tokenizes a script-like string as an ordinary string token", () => {
    const tokens = tokenizeJson('{"x": "<script>alert(1)</script>"}');
    const script = tokens.find((t) => t.text.includes("<script>"));
    expect(script?.type).toBe("string");
    expect(script?.text).toBe('"<script>alert(1)</script>"');
  });
});

describe("JsonViewer rendering", () => {
  it("renders script-like content as text — no script element is created", () => {
    const { container } = render(
      <JsonViewer value={"{\"evil\": \"<script>alert('xss')</script>\"}"} />,
    );
    expect(container.querySelector("script")).toBeNull();
    expect(container.textContent).toContain("<script>alert('xss')</script>");
  });

  it("renders event-handler markup as text — no img element is created", () => {
    const { container } = render(
      <JsonViewer value={'{"evil": "\\"><img src=x onerror=alert(1)>"}'} />,
    );
    expect(container.querySelector("img")).toBeNull();
    expect(container.textContent).toContain("<img src=x onerror=alert(1)>");
  });

  it("renders an empty payload safely", () => {
    const { container } = render(<JsonViewer value="" />);
    expect(container.querySelector("pre")).not.toBeNull();
  });
});
