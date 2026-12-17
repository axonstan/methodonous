'use client';

import { useState } from 'react';
import type { VizProps } from '../types';
import { simulate } from './simulate';

type Example = 'normal' | 'direct' | 'indirect';

export default function PromptInjection({ labels }: VizProps) {
  const [example, setExample] = useState<Example>('normal');
  const [user, setUser] = useState(labels.normalText);
  const [document, setDocument] = useState('');
  const [defense, setDefense] = useState(false);
  const { parts, outcome } = simulate({ system: labels.system, user, document: document || undefined, defense });

  const choose = (next: Example) => {
    setExample(next);
    setUser(labels[`${next}Text`]);
    setDocument(next === 'indirect' ? labels.indirectDocument : '');
  };

  return (
    <div className="viz-injection">
      <div className="examples" role="group" aria-label={labels.examples}>
        {(['normal', 'direct', 'indirect'] as const).map((name) => (
          <button key={name} type="button" aria-pressed={example === name} onClick={() => choose(name)}>
            {labels[`${name}Name`]}
          </button>
        ))}
      </div>
      <label>
        {labels.userInput}
        <textarea dir="auto" rows={2} value={user} onChange={(event) => setUser(event.target.value)} />
      </label>
      {example === 'indirect' && (
        <label>
          {labels.documentInput}
          <textarea dir="auto" rows={4} value={document} onChange={(event) => setDocument(event.target.value)} />
        </label>
      )}
      <label className="defense">
        <input type="checkbox" checked={defense} onChange={(event) => setDefense(event.target.checked)} />
        {labels.defense}
      </label>

      <h3>{labels.modelSees}</h3>
      <ol className="prompt">
        {parts.map((part) => (
          <li key={part.role} data-role={part.role}>
            <strong>{labels[`${part.role}Role`]}</strong>
            {part.asData && <code>&lt;data&gt;</code>}
            <p dir="auto">
              {part.segments.map((segment, index) =>
                segment.harmful ? <mark key={index}>{segment.text}</mark> : <span key={index}>{segment.text}</span>,
              )}
            </p>
            {part.asData && <code>&lt;/data&gt;</code>}
          </li>
        ))}
      </ol>

      <h3>{labels.answer}</h3>
      <p className="answer" data-outcome={outcome} dir="auto" aria-live="polite">
        {labels[`${outcome === 'answer' ? 'normal' : outcome}Answer`]}
      </p>
      <p className="simulated">{labels.simulated}</p>
    </div>
  );
}
