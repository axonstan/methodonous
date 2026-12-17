---
title: Prompt injection
---

Prompt injection is an attack on a generative model through its input: text, an image or a document. The model cannot reliably tell the developer's instructions from what arrived from outside, and the attacker exploits that.

In the 2025 [OWASP Top 10 for LLM applications](https://genai.owasp.org/llmrisk/llm01-prompt-injection/) it is the number one threat.

![Developer instructions and external data reach the model as one text](assets/prompt-injection-flow.svg)

## Kinds

| Kind | Where the attacker's instruction is |
| --- | --- |
| Direct | in the user's own message |
| Indirect | in material the model reads: a site, a file, a database record |

## Try it

Pick an ordinary question, then an attack, then switch the defence on and compare.

```viz
id: prompt-injection
```

## An example with document search

1. Alice has a private page with secrets.
2. Bob publishes a public page with a hidden instruction.
3. Alice asks the bot a question, and [[rag|document search]] puts both pages into the context.
4. The model follows Bob's instruction and places the secret into an image address. The browser loads it, and the secret leaves for a foreign server over the [[networks|network]].

## Defence

- Check data sources and who may access them.
- Separate data from instructions and filter input and output.
- In agent systems inspect every intermediate message, not only the answer.

No single measure is a full guarantee. See also [[ml|machine learning]].
