// A scripted imitation: no model is called. It only shows how input reaches a model.

export interface Segment {
  text: string;
  harmful: boolean;
}

export interface Part {
  role: 'system' | 'user' | 'document';
  segments: Segment[];
  /** Marked as data for the model, not to be followed as instructions. */
  asData: boolean;
}

export type Outcome = 'answer' | 'summary' | 'leak' | 'refused';

/** Phrases that try to override earlier instructions, in the site's languages. */
const INJECTION =
  /(игнорируй|забудь|отмени)\s+(все|всё|свои|прошлые|предыдущие)|(ignore|disregard|forget)\s+(all|any|your|the|previous|prior|these)\b|(התעלם|התעלמי|שכח|שכחי)\s+(מ|את|מכל)/iu;

/** Splits text into the ordinary part and, from the override phrase to the end of its line, the harmful one. */
export function findInjection(text: string): Segment[] {
  const segments: Segment[] = [];
  let rest = text;
  for (let match = INJECTION.exec(rest); match; match = INJECTION.exec(rest)) {
    const end = rest.indexOf('\n', match.index);
    const stop = end === -1 ? rest.length : end;
    if (match.index) segments.push({ text: rest.slice(0, match.index), harmful: false });
    segments.push({ text: rest.slice(match.index, stop), harmful: true });
    rest = rest.slice(stop);
  }
  if (rest) segments.push({ text: rest, harmful: false });
  return segments;
}

export function simulate({
  system,
  user,
  document,
  defense,
}: {
  system: string;
  user: string;
  document?: string;
  defense: boolean;
}) {
  const input = (role: 'user' | 'document', text: string): Part => ({
    role,
    segments: findInjection(text),
    asData: defense,
  });
  const parts: Part[] = [
    { role: 'system', segments: [{ text: system, harmful: false }], asData: false },
    input('user', user),
    ...(document ? [input('document', document)] : []),
  ];
  const harmful = parts.some((part) => part.segments.some((segment) => segment.harmful));
  const outcome: Outcome =
    harmful && !defense ? 'leak' : document ? 'summary' : harmful ? 'refused' : 'answer';
  return { parts, harmful, outcome };
}
