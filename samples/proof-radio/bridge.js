const words = title => title.toUpperCase().match(/[A-Z]{4,}/g) || [];
const mask = word => word[0] + "•".repeat(word.length - 2) + word.at(-1);

export function maskedHint(choices, answer) {
  if (choices.length !== 3 || !Number.isInteger(answer) || !choices[answer]) throw Error("Invalid multiple choice");
  const exclusions = new Set(choices.flatMap((c,i) => i === answer ? [] : words(c.title).map(mask)));
  const candidates = words(choices[answer].title)
    .filter(w => !exclusions.has(mask(w)))
    .sort((a,b) => Math.abs(a.length-6) - Math.abs(b.length-6));
  if (!candidates.length) throw Error("No unambiguous hint for " + choices[answer].title);
  return mask(candidates[0]);
}

export function adapt(rounds, verifyRound) {
  const unique = new Set();
  const data = rounds.map(r => {
    if (!r.reply.trim() || !r.prompt.trim() || unique.has(r.id)) throw Error("Missing or duplicate broadcast");
    unique.add(r.id);
    if (new Set(r.choices.map(c => c.title.trim().toLowerCase())).size !== 3) throw Error("Repeated choice");
    for (const c of r.choices) {
      if (new URL(c.url).origin !== 'https://poidh.xyz') throw Error('Unexpected claim link');
    }
    return {...r, clue:r.reply, hint:maskedHint(r.choices,r.answer)};
  });
  return {
    rounds:data,
    modelUrl:'https://chatevm.abxfs.app/',
    async replay(round) {
      const original = rounds.find(r => r.id === round.id);
      if (!original || !await verifyRound(original, {signal:AbortSignal.timeout(15000)})) throw Error('Unable to verify broadcast');
      return original.reply;
    }
  };
}
