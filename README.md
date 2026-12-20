# Brand Facts Protocol

Specification and documentation for the Brand Facts Protocol (BFP).

BFP is an open standard for brand facts that AI systems can read. A brand serves one machine-readable file of sourced, timestamped facts about itself from its own domain. A public registry mirrors published files and, for brands with no file yet, records facts from the brand's own pages as verbatim quotes, each with its page URL. AI applications, agents, and answer engines read the file or the registry record instead of reconstructing brand facts from third-party pages and training data of unknown age.

**Status: draft, open for comment. File format v0.1 (2026-07-30), unchanged. Registry sections v0.2 draft (2026-12-20). The registry is in development.**

## The file

```
https://brand.com/.well-known/brand-facts.json
```

Fallback location: `https://brand.com/brand-facts.json`

Domain control is the authentication. Only the party that controls the domain can serve the file, so the file's location is the proof of who is speaking. No certifier is required.

## Two fact classes

1. **First-party facts** (founding date, products, pricing, leadership, locations): the brand is the authoritative source. `"source": "brand-declared"` is sufficient.
2. **Third-party claims** (awards, rankings, certifications): declaration is not sufficient. These carry an external citation URL or are excluded.

## The registry

A registry record holds one brand's facts, each labeled by origin.

- `published`: copied without change from the brand's file. Takes precedence where the two disagree. Derived facts stay in the record for what the file does not cover.
- `derived`: the verbatim text from a public page on the brand's domain, with the page URL and fetch time. The registry does not rewrite it. Text that cannot be verified on the page is excluded.

A brand claims and corrects its record by publishing a conforming file. A registry accepts no payment for inclusion, content, or order. See [docs/registry.md](docs/registry.md) and sections 11 to 13 of the [v0.2 draft](specification/2026-12-20/spec.md).

## Two access modes

1. **Static file**: any crawler or agent fetches the JSON directly.
2. **MCP binding**: a brand may additionally expose the same facts through a [Model Context Protocol](https://modelcontextprotocol.io) server implementing the standard BFP tool set (`brand_facts_get`, `brand_facts_search`, `brand_facts_categories`). The static file remains canonical.

## Minimal example

```json
{
  "bfp_version": "2026-07-30",
  "updated": "2026-07-30T09:00:00Z",
  "brand": {
    "name": "Acme Coffee Co.",
    "domain": "acmecoffee.example",
    "description": "Specialty coffee roaster."
  },
  "facts": [
    {
      "id": "founded",
      "category": "history",
      "statement": "Acme Coffee Co. was founded in 2012 in Portland, Oregon.",
      "as_of": "2026-07-30",
      "source": "brand-declared"
    },
    {
      "id": "b-corp",
      "category": "claims",
      "statement": "Acme Coffee Co. is a certified B Corporation.",
      "as_of": "2026-07-30",
      "source": "https://www.bcorporation.net/en-us/find-a-b-corp/company/acme-coffee"
    }
  ]
}
```

## Repository contents

- [specification/](specification/) - versioned protocol specification
- [schema/](schema/) - JSON Schemas for brand-facts files and registry records
- [examples/](examples/) - published example files and example registry records
- [docs/](docs/) - documentation source for brandfactsprotocol.ai

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Spec changes go through issues and pull requests on this repository.

## License

Specification and documentation: CC BY 4.0. Code and schemas: MIT.
