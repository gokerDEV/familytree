/**
 * FTMD v1 conformance suite.
 *
 * These tests LOCK the v1 notation. If one of them fails, the change breaks
 * existing .ftmd files: do not update the expectation — introduce a new
 * notation version instead (see docs/ftmd-v1.md, "Versioning policy").
 */
import { describe, expect, it } from "vitest";
import {
  type FamilyTreeParseResult,
  FTMD_VERSION_DIRECTIVE,
  parseFamilyTree,
  withFtmdVersionDirective,
} from "@/lib/familytree";

const parse = (...lines: string[]) => parseFamilyTree(lines.join("\n"));
const person = (result: FamilyTreeParseResult, id: string) => {
  const found = result.document.persons.find((p) => p.id === id);
  if (!found) throw new Error(`person ${id} not found`);
  return found;
};
const codes = (result: FamilyTreeParseResult) =>
  result.issues.map((i) => [i.line, i.code, i.severity]);

describe("FTMD v1 — document", () => {
  it("empty document is valid", () => {
    const result = parse("");
    expect(result.ok).toBe(true);
    expect(result.document.persons).toEqual([]);
  });

  it("first '# ' heading is the title, later headings are ignored", () => {
    const result = parse("# First", "# Second", "- A");
    expect(result.document.title).toBe("First");
    expect(result.ok).toBe(true);
  });

  it("blank lines are ignored", () => {
    expect(parse("- A", "", "   ", "- B").document.roots).toHaveLength(2);
  });

  it("accepts CRLF and CR line endings", () => {
    const result = parseFamilyTree("- A\r\n  - + B\r  - C");
    expect(result.ok).toBe(true);
    expect(result.document.persons.map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
});

describe("FTMD v1 — version directive", () => {
  it("documents without a directive are v1", () => {
    expect(parse("- A").document.version).toBe(1);
  });

  it("accepts '<!-- ftmd v1 -->' as the first non-blank line", () => {
    const result = parse("", "<!-- ftmd v1 -->", "# T", "- A");
    expect(result.ok).toBe(true);
    expect(result.issues).toEqual([]);
    expect(result.document.version).toBe(1);
    expect(result.document.title).toBe("T");
  });

  it("is whitespace and case tolerant", () => {
    expect(parse("<!--FTMD   V1-->", "- A").ok).toBe(true);
  });

  it("rejects unknown versions", () => {
    expect(codes(parse("<!-- ftmd v2 -->", "- A"))).toEqual([
      [1, "unsupported-version", "error"],
    ]);
  });

  it("rejects a directive that is not the first non-blank line", () => {
    expect(codes(parse("# T", "<!-- ftmd v1 -->", "- A"))).toEqual([
      [2, "misplaced-version", "error"],
    ]);
  });

  it("withFtmdVersionDirective adds the directive once", () => {
    expect(FTMD_VERSION_DIRECTIVE).toBe("<!-- ftmd v1 -->");
    const once = withFtmdVersionDirective("# T\n- A");
    expect(once).toBe("<!-- ftmd v1 -->\n# T\n- A");
    expect(withFtmdVersionDirective(once)).toBe(once);
  });
});

describe("FTMD v1 — person", () => {
  it("parses name, surname, id, nickname, tags, dates and info", () => {
    const result = parse(
      '- Mary Ann Evans @mary1819 "George Eliot" [v, will] (1819-1880) {note one} {note two}',
    );
    expect(result.ok).toBe(true);
    expect(person(result, "mary1819")).toMatchObject({
      displayName: "Mary Ann Evans",
      name: "Mary Ann",
      surname: "Evans",
      nickname: "George Eliot",
      tags: ["v", "will"],
      birthDate: "1819",
      deathDate: "1880",
      info: "note one\nnote two",
    });
  });

  it("single word name has empty surname", () => {
    expect(person(parse("- Cher"), "cher")).toMatchObject({
      name: "Cher",
      surname: "",
    });
  });

  it("generates a slug id from name and dates when @id is missing", () => {
    expect(parse("- Zoë Brontë (1990)").document.persons[0]?.id).toBe(
      "zoe-bronte-1990",
    );
  });

  it("slug keeps non-Latin letters so different people never collide", () => {
    const result = parse("- Пётр Романов", "- Иван Романов", "- محمد علي");
    expect(result.document.persons.map((p) => p.id)).toEqual([
      "петр-романов",
      "иван-романов",
      "محمد-علي",
    ]);
  });

  it("slug transliterates letters without a decomposition", () => {
    expect(parse("- Dotless ı Straße Łukasz").document.persons[0]?.id).toBe(
      "dotless-i-strasse-lukasz",
    );
  });

  it("falls back to 'person' when nothing sluggable remains", () => {
    expect(parse("- !!!").document.persons[0]?.id).toBe("person");
  });

  it("first @id wins", () => {
    expect(parse("- A @one @two").document.persons[0]?.id).toBe("one");
  });

  it("ids allow letters, digits, '_' and '-'", () => {
    expect(parse("- A @a_B-9").document.persons[0]?.id).toBe("a_B-9");
  });

  it.each([
    ["(1945)", { birthDate: "1945", deathDate: undefined }],
    ["(1258-1324)", { birthDate: "1258", deathDate: "1324" }],
    ["(1258–1324)", { birthDate: "1258", deathDate: "1324" }],
    [
      "(12.03.1950 - 01.01.2000)",
      { birthDate: "12.03.1950", deathDate: "01.01.2000" },
    ],
    ["(c. 1500)", { birthDate: "c. 1500", deathDate: undefined }],
    ["(1900) (1950-1990)", { birthDate: "1950", deathDate: "1990" }],
  ])("date block %s", (block, expected) => {
    expect(parse(`- A @a ${block}`).document.persons[0]).toMatchObject(
      expected,
    );
  });

  it("same @id in several places is one person; attributes are merged", () => {
    const result = parse(
      "- A @a",
      "  - + B @b",
      "    - C @c [v]",
      "- D @d",
      "  - + C @c (1950)",
    );
    expect(result.document.persons).toHaveLength(4);
    expect(person(result, "c")).toMatchObject({
      tags: ["v"],
      birthDate: "1950",
    });
  });
});

describe("FTMD v1 — relations", () => {
  it("'- + X' under a person is a current union; children nest below it", () => {
    const result = parse("- A @a", "  - + B @b", "    - C @c");
    expect(result.document.unions).toEqual([
      expect.objectContaining({
        kind: "current",
        partnerIds: ["a", "b"],
        anchorPersonId: "a",
      }),
    ]);
    expect(result.document.childRelations).toEqual([
      expect.objectContaining({
        childId: "c",
        kind: "biological",
        unionId: "u1",
      }),
    ]);
  });

  it("'- x+ X' is a former union", () => {
    const result = parse("- A @a", "  - x+ B @b");
    expect(result.document.unions[0]?.kind).toBe("former");
  });

  it("inline 'A + B' and 'A x+ B' create unions", () => {
    const current = parse("- A @a + B @b", "  - C @c");
    expect(current.document.unions[0]).toMatchObject({
      kind: "current",
      partnerIds: ["a", "b"],
    });
    expect(current.document.childRelations[0]?.unionId).toBe("u1");
    expect(parse("- A @a x+ B @b").document.unions[0]?.kind).toBe("former");
  });

  it("'+' inside quotes, (), [] or {} is not an operator", () => {
    const result = parse('- A @a "x + y" (1 + 2) {a + b}');
    expect(result.document.persons).toHaveLength(1);
    expect(result.document.unions).toHaveLength(0);
  });

  it("'- a+ X' is adopted, '- ~ X' is step", () => {
    const result = parse(
      "- A @a",
      "  - + B @b",
      "    - a+ C @c",
      "    - ~ D @d",
    );
    expect(
      result.document.childRelations.map((r) => [r.childId, r.kind]),
    ).toEqual([
      ["c", "adopted"],
      ["d", "step"],
    ]);
  });

  it("a child directly under a person gets a single-parent relation", () => {
    const result = parse("- A @a", "  - C @c");
    expect(result.document.childRelations[0]).toMatchObject({
      parentId: "a",
      childId: "c",
      kind: "biological",
    });
    expect(result.document.unions[0]?.partnerIds).toEqual(["a"]);
  });

  it("multiple top-level persons are multiple roots", () => {
    expect(parse("- A", "- B").document.roots).toHaveLength(2);
  });
});

describe("FTMD v1 — issue codes", () => {
  it.each([
    [
      ["- A", "\t- B"],
      [2, "tab-indent", "error"],
    ],
    [
      ["- A", "hello"],
      [2, "invalid-line", "error"],
    ],
    [
      ["- A", "## Sub"],
      [2, "invalid-line", "error"],
    ],
    [
      ["- A", "<!-- comment -->"],
      [2, "invalid-line", "error"],
    ],
    [
      ["- A", "   - B"],
      [2, "invalid-indent", "error"],
    ],
    [
      ["- A", "    - B"],
      [2, "indent-jump", "error"],
    ],
    [["- + B"], [1, "spouse-without-person", "error"]],
    [
      ["- A", "  - + B", "    - + C"],
      [3, "spouse-without-person", "error"],
    ],
    [["- @onlyid"], [1, "missing-name", "error"]],
    [["- ~ + B"], [1, "empty-person", "error"]],
  ])("%j", (lines, expected) => {
    const result = parse(...lines);
    expect(result.ok).toBe(false);
    expect(codes(result)).toContainEqual(expected);
  });

  it("a line with an error is skipped, the rest still parses", () => {
    const result = parse("- A @a", "oops", "- B @b");
    expect(result.document.persons.map((p) => p.id)).toEqual(["a", "b"]);
  });
});
