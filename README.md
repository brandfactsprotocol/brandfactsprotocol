# Brand Facts Protocol

Specification and documentation for the Brand Facts Protocol (BFP).

BFP is an open standard for publishing verifiable brand facts that AI systems can read. A brand serves one machine-readable file of sourced, timestamped facts about itself from its own domain. AI applications, agents, and answer engines read the file instead of reconstructing brand facts from scraped copy.

**Status: v0.2 draft (2026-07-31).**

## The file

```
https://brand.com/.well-known/brand-facts.json
```

Fallback location: `https://brand.com/brand-facts.json`

Domain control is the authentication. Only the party that controls the domain can serve the file, so the file's location is the proof of who is speaking. No certifier is required.

## Two fact classes

1. **First-party facts** (founding date, products, pricing, leadership, locations): the brand is the authoritative source. Use `"provenance": { "type": "publisher" }`.
2. **Third-party claims** (awards, rankings, certifications): declaration is not sufficient. Use citation provenance with at least one external `evidence_urls` entry, or omit the claim.

## Two access modes

1. **Static file**: any crawler or agent fetches the JSON directly.
2. **MCP binding**: a brand may additionally expose the same facts through a [Model Context Protocol](https://modelcontextprotocol.io) server. BFP suggests interoperable names (`brand_facts_get`, `brand_facts_search`, `brand_facts_categories`) but does not require them for conformance. The static file remains canonical.

## Minimal example

```json
{
  "bfp_version": "2026-07-31",
  "updated": "2026-07-31T09:00:00Z",
  "brand": {
    "id": "brand:acme-coffee",
    "name": "Acme Coffee Co.",
    "domain": "acmecoffee.example",
    "description": "Specialty coffee roaster."
  },
  "facts": [
    {
      "id": "fact:founded",
      "subject": "brand:acme-coffee",
      "property": "https://schema.org/foundingDate",
      "value": "2012",
      "statement": "Acme Coffee Co. was founded in 2012.",
      "status": "active",
      "category": "history",
      "as_of": "2026-07-31T09:00:00Z",
      "provenance": {
        "type": "publisher"
      }
    }
  ]
}
```

## Repository contents

- [specification/](specification/) - versioned protocol specifications, including the [current v0.2 draft](specification/2026-07-31/spec.md)
- [schema/](schema/) - JSON Schemas, including the [current v0.2 schema](schema/2026-07-31/brand-facts.schema.json)
- [examples/](examples/) - published example files
- [docs/](docs/) - documentation source for brandfactsprotocol.ai

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Spec changes go through issues and pull requests on this repository.

## License

Specification and documentation: CC BY 4.0. Code and schemas: MIT.
