/** What a JSON value is; an object and an array have children, the rest are leaves. */
export type JsonKind = "object" | "array" | "string" | "number" | "boolean" | "null";

/**
 * One value of a JSON document as the viewer draws it. A number keeps the text it came with, so
 * 184500.00 stays 184500.00 and a long decimal is not rounded the way JSON.parse would round it; the
 * keys of an object keep the order the query wrote them in, even keys that look like numbers.
 */
export interface JsonNode {
  kind: JsonKind;
  /** The key under its object, or the place under its array; none for the value at the top. */
  key: string | null;
  /** true when key is the place in an array, drawn without quotes. */
  inArray: boolean;
  /** A string as it reads (escapes resolved), a number as written, true/false/null as words. */
  value: string;
  children: JsonNode[];
  /** Where the value sits, from the top: a key for remembering what is open. */
  path: string;
  depth: number;
}

/** The text is not JSON; at is where reading stopped. */
export class JsonError extends Error {
  constructor(readonly at: number) {
    super(`Not JSON at ${at}`);
  }
}

/**
 * Reads the text the server sent into a tree. The server checks the text first, so this is strict
 * as well: anything after the value, a trailing comma or a key without quotes is an error.
 */
export function parseJson(text: string): JsonNode {
  let at = 0;

  const space = () => {
    while (at < text.length && " \t\n\r".includes(text[at])) {
      at++;
    }
  };
  const fail = (): never => {
    throw new JsonError(at);
  };

  const readString = (): string => {
    const start = at;
    at++;
    while (at < text.length && text[at] !== '"') {
      at += text[at] === "\\" ? 2 : 1;
    }
    if (at >= text.length) {
      fail();
    }
    at++;
    try {
      // the escapes are read by the browser itself, so \u and the rest come out exactly
      return JSON.parse(text.slice(start, at));
    } catch {
      at = start;
      return fail();
    }
  };

  const readNumber = (): string => {
    const match = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(at));
    if (!match) {
      fail();
    }
    at += match![0].length;
    return match![0];
  };

  const readWord = (word: string): string => {
    if (text.startsWith(word, at)) {
      at += word.length;
      return word;
    }
    return fail();
  };

  const node = (key: string | null, inArray: boolean, path: string, depth: number): JsonNode => {
    space();
    const made = (kind: JsonKind, value: string, children: JsonNode[] = []): JsonNode =>
      ({ kind, key, inArray, value, children, path, depth });
    const c = text[at];
    if (c === "{") {
      at++;
      const children: JsonNode[] = [];
      space();
      if (text[at] === "}") {
        at++;
        return made("object", "", children);
      }
      for (;;) {
        space();
        if (text[at] !== '"') {
          fail();
        }
        const name = readString();
        space();
        if (text[at] !== ":") {
          fail();
        }
        at++;
        children.push(node(name, false, `${path}/${children.length}`, depth + 1));
        space();
        if (text[at] === ",") {
          at++;
          continue;
        }
        if (text[at] === "}") {
          at++;
          return made("object", "", children);
        }
        fail();
      }
    }
    if (c === "[") {
      at++;
      const children: JsonNode[] = [];
      space();
      if (text[at] === "]") {
        at++;
        return made("array", "", children);
      }
      for (;;) {
        children.push(node(String(children.length), true, `${path}/${children.length}`, depth + 1));
        space();
        if (text[at] === ",") {
          at++;
          continue;
        }
        if (text[at] === "]") {
          at++;
          return made("array", "", children);
        }
        fail();
      }
    }
    if (c === '"') {
      return made("string", readString());
    }
    if (c === "t" || c === "f") {
      return made("boolean", readWord(c === "t" ? "true" : "false"));
    }
    if (c === "n") {
      return made("null", readWord("null"));
    }
    return made("number", readNumber());
  };

  const root = node(null, false, "", 0);
  space();
  if (at < text.length) {
    fail();
  }
  return root;
}

/** A value as it is written in JSON: a string in quotes with its escapes, anything else as it is. */
export function literal(node: JsonNode): string {
  return node.kind === "string" ? JSON.stringify(node.value) : node.value;
}

/**
 * The document written out again, indented, with every value as it came: the text that is copied,
 * downloaded and shown in the text view.
 */
export function formatJson(root: JsonNode, indent = 2): string {
  const lines: string[] = [];
  const pad = (depth: number) => " ".repeat(depth * indent);
  const write = (node: JsonNode, depth: number, prefix: string, last: boolean) => {
    const comma = last ? "" : ",";
    if (node.kind !== "object" && node.kind !== "array") {
      lines.push(pad(depth) + prefix + literal(node) + comma);
      return;
    }
    const [open, close] = node.kind === "object" ? ["{", "}"] : ["[", "]"];
    if (!node.children.length) {
      lines.push(pad(depth) + prefix + open + close + comma);
      return;
    }
    lines.push(pad(depth) + prefix + open);
    node.children.forEach((child, i) =>
      write(child, depth + 1, node.kind === "object" ? JSON.stringify(child.key) + ": " : "", i === node.children.length - 1));
    lines.push(pad(depth) + close + comma);
  };
  write(root, 0, "", true);
  return lines.join("\n");
}

/** Every object and array of the tree, so all of them can be opened at once. */
export function containers(root: JsonNode): JsonNode[] {
  const found: JsonNode[] = [];
  const walk = (node: JsonNode) => {
    if (node.kind === "object" || node.kind === "array") {
      found.push(node);
      node.children.forEach(walk);
    }
  };
  walk(root);
  return found;
}

/** The objects and arrays open when the document is first shown: the top and the level under it. */
export function openAtStart(root: JsonNode, levels = 2): Set<string> {
  return new Set(containers(root).filter((node) => node.depth < levels).map((node) => node.path));
}
