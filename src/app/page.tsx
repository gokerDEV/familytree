import type { Metadata } from "next";
import { FamilyTreeEditor } from "@/components/family-tree-editor";

export const metadata: Metadata = {
  title: "Editor",
  description:
    "Create, explore, and export a family tree in your browser with the open-source FTMD editor.",
};

export default function EditorPage() {
  return (
    <main className="flex h-dvh w-full flex-col overflow-hidden bg-background">
      <FamilyTreeEditor />
    </main>
  );
}
