# What is the Brand Facts Protocol (BFP)?

BFP (Brand Facts Protocol) is an open standard for brand facts that AI systems can read. Every fact is one sentence with a date and a source.

BFP has two parts.

**The file.** A brand publishes one machine-readable file of facts about itself (products, pricing, leadership, locations, history) at a well-known location on its own domain.

**The registry.** A public index of brand facts, open to any AI system. The registry mirrors every published file it finds. For a brand with no file yet, the registry reads the brand's own public pages and records facts from them. Each of those facts carries the page URL, the fetch time, and the exact text it came from.

BFP is a nutrition label for a brand: a standard place, a standard format, and a standard of evidence.

## Two tiers, always labeled

| Tier | Who states the fact | Evidence |
|---|---|---|
| Published | The brand, in its own file on its own domain | Domain control |
| Derived | The registry, reading the brand's public pages | Page URL, fetch time, verbatim quote |

Both tiers can appear in one record, because a brand's file may not cover everything on its site. Where the two disagree, the published fact is the brand's statement on the record. A derived fact with no verbatim quote from the brand's page is left out.

## What can BFP enable?

* An AI assistant answering "how much does this cost?" reads current pricing from the brand, dated and sourced, instead of a two-year-old review.
* A shopping agent checks who makes a product and whether a certification claim carries a source before recommending it.
* An answer engine separates what a brand states about itself from what third parties say, and attributes each accordingly.
* A brand sees the facts AI systems can read about it today, and corrects them by publishing one file.

## Why does BFP matter?

* **Brands**: a public record of your facts exists from day one. Publish a file to take control of it. Every fact has a date and a source.
* **AI applications and agents**: one place and one format for brand facts, with a clear trust rule. Published facts are the brand's own statements, authenticated by domain control. Derived facts link to the exact text on the brand's page. Third-party claims carry citations or are excluded.
* **End users**: answers grounded in dated, sourced facts.

## How it works

**One file.** `https://brand.com/.well-known/brand-facts.json`. Domain control is the authentication: only the party controlling the domain can serve the file, so its location is the proof of who is speaking.

**One registry record per brand.** Available as JSON and as Markdown at a stable URL, with no login. If the brand publishes a file, the record carries every fact from it. Derived facts with their evidence fill in what the file does not cover, and make up the whole record when the brand has no file.

**Claim by publishing.** A brand takes control of its record by serving a conforming file from its domain. No account is required. The registry applies the file within 24 hours.

**Two fact classes.** First-party facts (the brand's own affairs) come from the brand's file or the brand's pages. Third-party claims (awards, rankings, certifications) require an external citation URL or are excluded.

**Open and free of paid content.** The specification is CC BY 4.0. The registry accepts no payment for inclusion, content, or order, and carries no sponsored content.

**Access modes.** Any agent can fetch the static file or the registry record. The same facts can be served through a Model Context Protocol server implementing the standard BFP tool set. The brand's static file remains canonical.

## Status

BFP is a draft specification, open for comment. The file format is v0.1 (2026-07-30) and is unchanged. The registry sections are a v0.2 draft (2026-12-20). The registry is in development and serves no records yet. Nothing here guarantees that any given AI system consumes the file or the registry today.

## Start building

* **Publish brand facts**: write and validate your first brand-facts.json
* **Consume brand facts**: fetch, verify, and attribute facts in your application or agent
* **Read the specification**: full protocol details
* **Read about the registry**: records, tiers, evidence, removal, and corrections
* **Serve facts over MCP**: reference MCP server for a brand-facts file
