"use client";

import { buttonVariants } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { REPOSITORY_URL } from "@/lib/site";

function Code({ children }: { children: string }) {
  return (
    <pre className="overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed text-foreground">
      {children}
    </pre>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <h3 className="font-heading text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function RefTable({ rows }: { rows: Array<[string, string]> }) {
  return (
    <table className="w-full text-sm">
      <tbody>
        {rows.map(([syntax, meaning]) => (
          <tr key={syntax} className="border-b border-border last:border-0">
            <td className="py-1.5 pr-4 align-top">
              <code className="whitespace-nowrap rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                {syntax}
              </code>
            </td>
            <td className="py-1.5 text-muted-foreground">{meaning}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const EXAMPLE = `<!-- ftmd v1 -->
# Tudor Dynasty

- Henry VII @henry7 "Henry VII" [v] (1457-1509)
  - + Elizabeth of York @elizabeth_york (1466-1503)
    - Arthur Tudor @arthur_tudor (1486-1502)
      - + Catherine of Aragon @catherine_aragon
    - Henry VIII @henry8 "Henry VIII" [v] (1491-1547)
      - x+ Catherine of Aragon @catherine_aragon (1485-1536)
        - Mary I @mary1 "Mary I" [v] (1516-1558)
      - x+ Anne Boleyn @anne_boleyn (1501-1536)
        - Elizabeth I @elizabeth1 "Elizabeth I" [v] (1533-1603)
      - + Jane Seymour @jane_seymour (1508-1537)
        - Edward VI @edward6 "Edward VI" [v] (1537-1553)`;

export function FamilyTreeHowToSheet() {
  return (
    <Sheet>
      <SheetTrigger
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        How to
      </SheetTrigger>
      <SheetContent
        side="right"
        className="w-[85vw] data-[side=right]:max-w-full! data-[side=right]:w-xl flex flex-col gap-0 p-0"
      >
        <SheetHeader className="p-6 pb-2 text-left">
          <SheetTitle>How to write a family tree</SheetTitle>
          <SheetDescription>
            Family trees are written in FTMD v1 — a nested Markdown list.
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="flex-1 min-h-0 p-6 pt-4">
          <div className="flex flex-col gap-6 pb-8">
            <Section title="Example">
              <Code>{EXAMPLE}</Code>
            </Section>

            <Separator />

            <Section title="Structure">
              <RefTable
                rows={[
                  [
                    "<!-- ftmd v1 -->",
                    "Version directive. Optional; if used it must be the first line.",
                  ],
                  ["# Title", "Tree title. The first heading is used."],
                  ["- Person", "A person. Top-level items are tree roots."],
                  [
                    "2 spaces",
                    "One nesting level. No tabs, and only one level deeper at a time.",
                  ],
                ]}
              />
              <p className="text-sm text-muted-foreground">
                Every non-empty line must be a heading or a list item. Other
                lines (paragraphs, <code>##</code>, comments) are reported as
                errors and skipped.
              </p>
            </Section>

            <Section title="Relations">
              <RefTable
                rows={[
                  ["- + Partner", "Current spouse of the person above."],
                  ["- x+ Partner", "Former / divorced spouse."],
                  [
                    "- Child",
                    "Biological child (of the union or person above).",
                  ],
                  ["- a+ Child", "Adopted child."],
                  ["- ~ Child", "Step child."],
                  [
                    "- A + B",
                    "Inline couple on one line; children nest below.",
                  ],
                  ["- A x+ B", "Inline former couple."],
                ]}
              />
              <Code>{`- Mother @mom
  - + Father @dad        ← union
    - Child @kid         ← child of mom + dad
  - Only Mom's Child     ← single parent`}</Code>
            </Section>

            <Section title="Person details">
              <p className="text-sm text-muted-foreground">
                Write the name, then add any of these tokens in any order:
              </p>
              <RefTable
                rows={[
                  [
                    "@id",
                    "Explicit id (letters, digits, _ and -). Same id = same person.",
                  ],
                  ['"Nick"', "Nickname."],
                  [
                    "(1945)",
                    "Birth year. (1945-2020) or (1 May 1945 - 2020) for birth – death.",
                  ],
                  ["{text}", "Free-text note. Can be used several times."],
                  ["[v, will]", "Tags, comma separated."],
                ]}
              />
              <Code>{`- Henry Tudor @henry8 "Henry VIII" [v] (1491-1547) {King of England}`}</Code>
              <p className="text-sm text-muted-foreground">
                The last word of the name is the surname. Without{" "}
                <code>@id</code> an id is generated from the name and dates.
              </p>
            </Section>

            <Section title="Status tags">
              <RefTable
                rows={[
                  ["[v]", "Heir"],
                  ["[m1/2]", "Inheritance share (any tag starting with m)"],
                  ["[x]", "Excluded from inheritance"],
                  ["[red]", "Renounced"],
                  ["[will]", "Named in will"],
                ]}
              />
              <p className="text-sm text-muted-foreground">
                Colors and visibility of tags can be changed with the brush
                button next to the template selector.
              </p>
            </Section>

            <Section title="Tips">
              <ul className="list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
                <li>
                  To show a person in two families (e.g. married into another
                  branch), write them twice with the same <code>@id</code>.
                </li>
                <li>
                  Portraits are linked by <code>@id</code>. Give people explicit
                  ids before adding images so renaming does not unlink them.
                </li>
                <li>
                  Use <strong>Export</strong> to back up your tree with its
                  images; data otherwise lives only in this browser.
                </li>
                <li>
                  Right-click the preview to download SVG or FTMD. Zoom with{" "}
                  <code>+</code> / <code>-</code>, fit with <code>0</code>.
                </li>
              </ul>
            </Section>

            <a
              href={`${REPOSITORY_URL}/blob/main/docs/ftmd-v1.md`}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-primary underline underline-offset-4"
            >
              Full FTMD v1 specification
            </a>
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
