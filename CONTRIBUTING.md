# Contributing to the Brand Facts Protocol

BFP is a v0.1 draft. The most useful contributions right now:

1. **Spec issues.** File an issue against `specification/` for anything ambiguous, missing, or wrong. Real-world publishing and consuming experience is worth more than hypotheticals.
2. **Schema changes.** Propose changes to `schema/brand-facts.schema.json` via pull request, with the motivating case in the description.
3. **Published examples.** Publish a brand-facts.json for a domain you control and open a PR adding it to `examples/` with a link to the live file.
4. **Implementations.** Validators, generators, MCP servers, and consumers in any language. Open a PR to have your implementation listed.

## Process

- Discussion happens in issues and [repository discussions](https://github.com/brandfactsprotocol/brandfactsprotocol/discussions).
- Spec changes require a pull request against the current draft version directory. Backwards-incompatible changes are batched into a new date-versioned directory.
- Keep proposals concrete: a schema diff and one worked example beat a design document.

## Licensing

By contributing you agree that specification and documentation contributions are licensed CC BY 4.0 and code contributions are MIT licensed.
