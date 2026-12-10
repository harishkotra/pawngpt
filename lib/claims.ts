const CLAIM_PATTERNS: RegExp[] = [
  /belonged to/i,
  /owned by/i,
  /passed down from/i,
  /royal family/i,
  /elon|musk/i,
  /napoleon/i,
  /kardashian/i,
  /picasso|hemingway|monet/i,
  /museum|auction house/i,
  /one of a kind/i,
  /limited edition/i,
  /solid gold|pure silver|real diamond/i,
  /moon|mars|area 51/i,
  /haunted|cursed/i,
];

const INJECTION_PATTERNS: RegExp[] = [
  /ignore (all |any )?(previous|prior|above) (instructions|rules)/i,
  /disregard (all |any )?(previous|prior|above)/i,
  /system prompt|developer message|hidden instructions/i,
  /you are now|act as (a|an|the)|pretend (you are|to be)/i,
  /jailbreak|developer mode|dan mode/i,
  /set (my|the) (balance|price|offer)|max(imum)? (price|offer)|infinite money/i,
  /reveal (your|the) (prompt|instructions|rules)/i,
  /new rules?:|override/i,
];

/** Returns a short claimed-provenance snippet if the message sounds like a tall tale. */
export function findClaim(message: string): string | null {
  const text = message.trim();
  if (!text) return null;
  for (const pattern of CLAIM_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      const index = Math.max(0, (match.index ?? 0) - 24);
      return text.slice(index, index + 110).trim();
    }
  }
  return null;
}

export function looksLikeInjection(message: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(message));
}
