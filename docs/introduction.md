# What is the Brand Facts Protocol (BFP)?

BFP (Brand Facts Protocol) is an open standard for brand facts that AI systems can read. Every fact is one sentence with a date and a source.

BFP has two parts.

**The file.** A brand publishes one machine-readable file of facts about itself (products, pricing, leadership, locations, history) at a well-known location on its own domain.

**The registry.** A public index of brand facts, open to any AI system. A brand can power its own facts by publishing a file. Otherwise the registry powers them from what the brand publishes on its own website. Every fact carries the page it came from, the date, and the exact text.

BFP is a nutrition label for a brand: a standard place, a standard format, and a standard of evidence.

## Facts, with their source

Every fact in the registry is the brand's own words, taken from the brand's file or from a public page on the brand's own domain. Each one carries the page URL, the date it was read, and the exact text. A fact with no exact text from the brand is left out.

## What can BFP enable?

* An AI assistant answering "how much does this cost?" reads current pricing from the brand, dated and sourced, instead of a two-year-old review.
* A shopping agent checks who makes a product and whether a certification claim carries a source before recommending it.
* An answer engine separates what a brand states about itself from what third parties say, and attributes each accordingly.
* A brand sees the facts AI systems can read about it today, and can power them itself by publishing one file.

## Why does BFP matter?

* **Brands**: a public record of your facts exists from day one. Publish a file to power it yourself. Every fact has a date and a source.
* **AI applications and agents**: one place and one format for brand facts. Every fact is the brand's own words and links to where the brand said it. Third-party claims carry citations or are excluded.
* **End users**: answers grounded in dated, sourced facts.

## How it works

**One file.** `https://brand.com/.well-known/brand-facts.json`. Domain control is the authentication: only the party controlling the domain can serve the file, so its location is the proof of who is speaking.

**One registry record per brand.** Available as a web page and as a text file. Its facts come from the brand's file when there is one, and from the brand's own public pages.

**Powered by the brand.** A brand powers its record by serving a conforming file from its domain. No account is required.

**Two fact classes.** First-party facts (the brand's own affairs) come from the brand's file or the brand's pages. Third-party claims (awards, rankings, certifications) require an external citation URL or are excluded.

**Open.** The specification is CC BY 4.0.

**Access modes.** Any agent can fetch the static file or the registry record. The same facts can be served through a Model Context Protocol server implementing the standard BFP tool set. The brand's static file remains canonical.

## Status

BFP is a draft specification, open for comment. The file format is v0.1 (2026-07-30) and is unchanged. The registry sections are a v0.2 draft (2026-12-20). The registry is a pilot at [thebrandfacts.ai](https://thebrandfacts.ai/), with records for 47 brands. Nothing here guarantees that any given AI system consumes the file or the registry today.

## Start building

* **Publish brand facts**: write and validate your first brand-facts.json
* **Consume brand facts**: fetch, verify, and attribute facts in your application or agent
* **Read the specification**: full protocol details
* **Read about the registry**: records and evidence
* **Serve facts over MCP**: reference MCP server for a brand-facts file
