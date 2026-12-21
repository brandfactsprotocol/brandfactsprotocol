# The BFP Registry

The registry is a public index of brand facts. It is open to any AI system.

**Status: pilot. The registry is at [thebrandfacts.ai](https://thebrandfacts.ai/), with records for 47 brands, each as a web page and a text file.**

## What a record contains

One record per brand domain. Every fact has a date and a source.

Facts come from what the brand publishes: its own file at `/.well-known/brand-facts.json` when it has one, and the public pages on its own domain. Each fact carries the page URL, the date it was read, and the exact text that supports it.


## Rules the registry follows

1. No quote, no fact. A fact is served only after code confirms that its quote appears on the brand's page.
2. A statement asserts only what its quote supports.
3. A fact is removed when its quote no longer appears on the page.
4. A price stays for as long as it is on the page.
5. A third-party claim (award, ranking, certification) appears only with a link to the external authority.

## For AI applications and agents

* Attribute a fact to the brand and to the page it came from, with its date.
* `evidence.url` and `evidence.quote` let you check a fact against the page yourself.

## How the registry reads pages

The registry reads only pages that are public without a login.

Full rules are in sections 11 and 12 of the specification.
