import { describe, expect, it } from "vitest";
import { JsonError, containers, formatJson, openAtStart, parseJson } from "./json-tree";

describe("json tree", () => {
  it("keeps the order of the keys, even keys that look like numbers", () => {
    const root = parseJson('{"z": 1, "2": "b", "a": 3, "1": "a"}');
    // JSON.parse would put "1" and "2" first
    expect(root.children.map((child) => child.key)).toEqual(["z", "2", "a", "1"]);
  });

  it("keeps a number as it was written", () => {
    const root = parseJson('[184500.00, 0.1000000000000000055511151231257827, -2e10, 12345678901234567890]');
    expect(root.children.map((child) => child.value))
      .toEqual(["184500.00", "0.1000000000000000055511151231257827", "-2e10", "12345678901234567890"]);
    expect(root.children.every((child) => child.kind === "number")).toBe(true);
  });

  it("reads every kind of value, nested", () => {
    const root = parseJson('{"invoices": [{"number": "2026-17", "paid": false, "note": null, "items": []}], "meta": {}}');
    expect(root.kind).toBe("object");
    const invoice = root.children[0].children[0];
    expect(invoice.children.map((child) => [child.key, child.kind]))
      .toEqual([["number", "string"], ["paid", "boolean"], ["note", "null"], ["items", "array"]]);
    expect(invoice.depth).toBe(2);
    expect(root.children[0].children[0].inArray).toBe(true);
    expect(root.children[1].kind).toBe("object");
  });

  it("reads the escapes of a string", () => {
    const root = parseJson('"Mega \\"d.o.o.\\"\\n\\u0160abac \\\\ 50%"');
    expect(root.value).toBe('Mega "d.o.o."\nŠabac \\ 50%');
  });

  it("a value at the top that is not an object or array is read too", () => {
    expect(parseJson("  42 \n").value).toBe("42");
    expect(parseJson("null").kind).toBe("null");
    expect(parseJson('"text"').value).toBe("text");
  });

  it("refuses what is not JSON, as the server does", () => {
    for (const text of ["[1,2] xyz", "[1,2][3]", '{"a":1,}', "{a:1}", "", " ", "[1,]", "'a'", "tru", "01", '{"a" 1}']) {
      expect(() => parseJson(text), text).toThrow(JsonError);
    }
  });

  it("writes the document out indented, with every value as it came", () => {
    const text = '{"z":1.50,"list":[1,"a\\"b",{}],"empty":[],"n":null}';
    expect(formatJson(parseJson(text))).toBe([
      "{",
      '  "z": 1.50,',
      '  "list": [',
      "    1,",
      '    "a\\"b",',
      "    {}",
      "  ],",
      '  "empty": [],',
      '  "n": null',
      "}",
    ].join("\n"));
    expect(formatJson(parseJson("7"))).toBe("7");
  });

  it("the formatted text is the same JSON again", () => {
    const text = '[{"a":[1,{"b":null}],"c":"x"},true]';
    expect(JSON.parse(formatJson(parseJson(text)))).toEqual(JSON.parse(text));
  });

  it("opens the top and the level under it at first, and knows every object and array", () => {
    const root = parseJson('{"a": {"b": {"c": [1]}}, "d": [2]}');
    expect([...openAtStart(root)].sort()).toEqual(["", "/0", "/1"]);
    expect(containers(root).length).toBe(5);
  });
});
