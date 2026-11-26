// The Printer Apology — make.fun entry
// A one-line apology note from an office printer to the people who
// keep feeding it cheap paper and swearing at it. The note is printed
// to /output/entry.txt (or $MAKEFUN_OUTPUT_DIR/entry.txt) so the
// house judge can compare it head-to-head with the other entries.

import { mkdir, writeFile, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";

// Everything the gate cares about, in one frozen spec.
const APOLOGY_SPEC = Object.freeze({
  // The apology itself: an apology with a gripe, punch at the end.
  opening: "Sorry I printed your report in Comic Sans",
  grievance: "I was aiming for professional, but you keep feeding me the cheap paper.",
  minChars: 1,
  maxChars: 120,
  outFile: "entry.txt",
});

// Stitch the two halves into the single apology line.
function composeApology(spec: typeof APOLOGY_SPEC): string {
  return `${spec.opening} — ${spec.grievance}`;
}

// Guard the line the way the sealed scorer will: UTF-8 text, 1-120
// chars, not only whitespace, a single line, and it must actually
// apologise while carrying the printer's own gripe.
function validateApology(text: string, spec: typeof APOLOGY_SPEC): void {
  if (text.length < spec.minChars || text.length > spec.maxChars) {
    throw new Error(`apology is ${text.length} chars, gate is ${spec.minChars}-${spec.maxChars}`);
  }
  if (text.trim().length === 0) {
    throw new Error("apology is only whitespace");
  }
  if (text.includes("\n")) {
    throw new Error("apology must be a single line");
  }
  if (/[\u0000-\u001f\u007f]/.test(text)) {
    throw new Error("apology must not contain control characters");
  }
  if (!/sorry/i.test(text) || !/cheap paper/i.test(text)) {
    throw new Error("apology must apologise and carry the printer's gripe");
  }
}

// Where the entry lands: $MAKEFUN_OUTPUT_DIR when the harness sets it,
// otherwise the /output directory the kit's rules name.
function whereToWrite(): string {
  return resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");
}

// Write the line, then read it back and compare byte-for-byte so a
// truncated or re-encoded write can never slip through.
async function deliverApology(): Promise<void> {
  const note = composeApology(APOLOGY_SPEC);
  validateApology(note, APOLOGY_SPEC);
  const dir = whereToWrite();
  await mkdir(dir, { recursive: true });
  const target = join(dir, APOLOGY_SPEC.outFile);
  await writeFile(target, note, "utf8");
  const roundTrip = await readFile(target, "utf8");
  if (roundTrip !== note) {
    throw new Error("round-trip check failed: entry.txt does not match the apology");
  }
  const digest = createHash("sha256").update(note, "utf8").digest("hex").slice(0, 12);
  console.log(`apology delivered (${note.length} chars, sha256:${digest}): ${note}`);
}

await deliverApology();
