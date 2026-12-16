import { latinToCyrillic } from "./serbian-script";

describe("Serbian Latin written in Cyrillic", () => {
  it("writes every Serbian letter, small and capital", () => {
    expect(latinToCyrillic("abcčćdđefghijklmnoprsštuvzž")).toBe("абцчћдђефгхијклмнопрсштувзж");
    expect(latinToCyrillic("ABCČĆDĐEFGHIJKLMNOPRSŠTUVZŽ")).toBe("АБЦЧЋДЂЕФГХИЈКЛМНОПРСШТУВЗЖ");
  });

  it("two Latin characters of one letter become one Cyrillic letter", () => {
    expect(latinToCyrillic("Ljiljana, Njegoš, Džamija")).toBe("Љиљана, Његош, Џамија");
    expect(latinToCyrillic("LJUBAV NJIVA DŽEP")).toBe("ЉУБАВ ЊИВА ЏЕП");
    expect(latinToCyrillic("Datum računa")).toBe("Датум рачуна");
  });

  it("what is not a Serbian letter stays as it is", () => {
    expect(latinToCyrillic("Broj {0} od 2026 (x, y, q, w)!")).toBe("Број {0} од 2026 (x, y, q, w)!");
    expect(latinToCyrillic("")).toBe("");
  });
});
