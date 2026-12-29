import assert from "node:assert/strict";

/** Checks that an SVG is well formed and has no broken numbers. */
export function checkSvg(svg: string): void {
  const open: string[] = [];
  const text = svg.replace(/<(\/?)([a-zA-Z]+)((?:\s[\w:-]+="[^"<]*")*)\s*(\/?)>/g, (_, close, tag, _attrs, self) => {
    if (close) assert.equal(open.pop(), tag, "tags close in order");
    else if (!self) open.push(tag);
    return "";
  });
  assert.deepEqual(open, []);
  assert.ok(svg.startsWith("<svg ") && !/[<>]/.test(text), "no stray brackets");
  assert.doesNotMatch(text, /&(?!#\d+;)/);
  assert.doesNotMatch(svg.replace(/base64,[^)]*/g, ""), /NaN|undefined|Infinity|\[object|="-\d[^"]*" (?:height|rx)=/);
}
