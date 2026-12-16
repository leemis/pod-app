import "server-only";
import { RegExpMatcher, englishDataset, englishRecommendedTransformers } from "obscenity";
import type { LyricPart } from "@/lib/shared/lyrics";

// Clean lyrics (REQ-5 AC5): the English word list in the obscenity package [S32], with its
// recommended transformers so spellings like "sh1t" or "fuuuck" are caught too.

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });

/** True when no part label or line contains a word on the list. */
export function isClean(parts: LyricPart[]): boolean {
  return parts.every((part) => !matcher.hasMatch(part.label) && part.lines.every((line) => !matcher.hasMatch(line)));
}
