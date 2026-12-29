import { box, Pen } from "./draw.ts";

const pen = new Pen("system");

export function errorCard(message: string, dark: boolean, width = 400): string {
  const [bg, line, title, text] = dark ? ["#292631", "#45424f", "#ff7f61", "#f3f0e8"] : ["#ffffff", "#d1d9e0", "#b3261e", "#1f2328"];
  const body = box(0.5, 0.5, width - 1, 99, bg!, 8, `stroke="${line}"`)
    + pen.text(20, 34, "This card could not be drawn", { size: 15, bold: true, fill: title! })
    + pen.wrap(message, 13, width - 40, 2).map((l, i) => pen.text(20, 58 + i * 19, l, { size: 13, fill: text! })).join("");
  return pen.svg(width, 100, `This card could not be drawn. ${message}`, body);
}
