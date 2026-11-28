import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from "obscenity";

const matcher = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});

// Extra words to block that the library may not catch.
const EXTRA_BLOCKED = ["nazi", "hitler", "kkk", "rapist", "pedo", "nigg", "fag", "retard"];

export function checkBracketName(raw: string): { name?: string; error?: string } {
  const name = raw.replace(/\s+/g, " ").trim();
  if (name.length < 3) return { error: "Bracket name must be at least 3 characters." };
  if (name.length > 40) return { error: "Bracket name must be 40 characters or fewer." };
  if (!/^[\p{L}\p{N} .,'!?&()#@_-]+$/u.test(name))
    return { error: "Bracket name can only use letters, numbers, spaces and basic punctuation." };
  const squashed = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (matcher.hasMatch(name) || matcher.hasMatch(squashed) || EXTRA_BLOCKED.some((w) => squashed.includes(w)))
    return { error: "That bracket name isn't allowed. Please choose something else." };
  return { name };
}
