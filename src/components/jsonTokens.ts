/**
 * JSON tokenizer used by JsonViewer for syntax highlighting.
 *
 * Security: the output text is always the exact input substring, so quotes,
 * backslashes, Unicode, newlines and HTML-significant characters (<, >, &)
 * are preserved verbatim and safe to render as React text.
 */

export type JsonTokenType = "key" | "string" | "number" | "boolean" | "null" | "punctuation";

export interface JsonToken {
  type: JsonTokenType;
  text: string;
}

const WS = new Set([" ", "\t", "\n", "\r"]);

/** Tokenize a JSON string. Pure function — no parsing failures, no HTML. */
export function tokenizeJson(value: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  const n = value.length;
  let i = 0;

  const push = (type: JsonTokenType, text: string) => {
    if (text.length > 0) tokens.push({ type, text });
  };

  while (i < n) {
    const ch = value[i];

    // String literal — consume escapes verbatim so a quote inside an
    // escaped sequence ("\"") never ends the string early.
    if (ch === '"') {
      let j = i + 1;
      let str = '"';
      while (j < n) {
        const c = value[j];
        str += c;
        if (c === "\\") {
          if (j + 1 < n) {
            str += value[j + 1];
            j += 2;
          } else {
            j += 1;
          }
          continue;
        }
        if (c === '"') {
          j += 1;
          break;
        }
        j += 1;
      }
      // A string is a key only when the next non-whitespace char is ':'
      let k = j;
      while (k < n && WS.has(value[k])) k++;
      push(value[k] === ":" ? "key" : "string", str);
      i = j;
      continue;
    }

    // Number (JSON: -?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?)
    if (ch === "-" || (ch >= "0" && ch <= "9")) {
      let j = i + 1;
      while (j < n && /[0-9.eE+-]/.test(value[j])) j++;
      push("number", value.slice(i, j));
      i = j;
      continue;
    }

    // Literals
    if (value.startsWith("true", i)) {
      push("boolean", "true");
      i += 4;
      continue;
    }
    if (value.startsWith("false", i)) {
      push("boolean", "false");
      i += 5;
      continue;
    }
    if (value.startsWith("null", i)) {
      push("null", "null");
      i += 4;
      continue;
    }

    // Punctuation / whitespace / anything else — default colour
    push("punctuation", ch);
    i += 1;
  }

  return tokens;
}
