/** Serbian letters of two Latin characters, each one Cyrillic letter; they are read before the single ones. */
const DIGRAPHS: Record<string, string> = {
  "lj": "љ", "Lj": "Љ", "LJ": "Љ",
  "nj": "њ", "Nj": "Њ", "NJ": "Њ",
  "dž": "џ", "Dž": "Џ", "DŽ": "Џ",
};

const LETTERS: Record<string, string> = {
  a: "а", b: "б", c: "ц", č: "ч", ć: "ћ", d: "д", đ: "ђ", e: "е", f: "ф", g: "г", h: "х", i: "и",
  j: "ј", k: "к", l: "л", m: "м", n: "н", o: "о", p: "п", r: "р", s: "с", š: "ш", t: "т", u: "у",
  v: "в", z: "з", ž: "ж",
};

/**
 * Serbian Latin written in Cyrillic, letter by letter, as the two scripts map one to one. What is not a
 * Serbian letter (q, w, x, y, digits, signs, {0}) stays as it is; a foreign word or a name such as
 * "Excel" is written in Cyrillic too, so the result is a proposal to read, not a final text.
 */
export function latinToCyrillic(text: string): string {
  let result = "";
  for (let i = 0; i < text.length; i++) {
    const pair = DIGRAPHS[text.substring(i, i + 2)];
    if (pair) {
      result += pair;
      i++;
      continue;
    }
    const char = text[i];
    const lower = LETTERS[char];
    if (lower) {
      result += lower;
      continue;
    }
    const upper = LETTERS[char.toLowerCase()];
    result += upper ? upper.toUpperCase() : char;
  }
  return result;
}
