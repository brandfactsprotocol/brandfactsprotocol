# The BFP Registry

The registry is a public index of brand facts. It is open to any AI system, with no login and no fee.

**Status: in development. The registry serves no records yet.**

## What a record contains

One record per brand domain, as JSON and as Markdown. Every fact has a date, a source, and an origin.

* **Published** facts are copied without change from the brand's own file at `/.well-known/brand-facts.json`.
* **Derived** facts are read from public pages on the brand's own domain. Each one is the verbatim text from the page, with the page URL, the fetch time, and a short topic label.

## Rules the registry follows

1. The fact is the quote. A derived fact is the page's own text, word for word. The registry does not rewrite it.
2. No quote, no fact. A derived fact is served only after code confirms that its text appears on the fetched page.
3. Published and derived facts sit side by side, each labeled. A derived fact that restates a published fact is dropped. Where the two disagree, both are shown and the published fact is listed first.
4. A derived fact is removed when its quote no longer appears on the page.
5. A derived price stays for as long as it is on the page. The page is checked every day.
6. A third-party claim (award, ranking, certification) appears only with a link to the external authority.
7. No payment is accepted for inclusion, content, or order. No sponsored content appears in a record.

## For brands

* **Correct your record.** Publish a conforming file on your domain. The registry applies it within 24 hours. Domain control is the authentication, and no account is required.
* **Remove your record.** Send a request from an address at your domain, or disallow the registry's user agent in robots.txt.
* **Report an error.** Every record shows a corrections contact.

## For AI applications and agents

* Attribute a published fact to the brand.
* Attribute a derived fact to the brand's page and the fetch date.
* Where a published fact and a derived fact disagree, use the published fact.
* `evidence.url` and `evidence.quote` let you check a derived fact against the page yourself.

## How the registry reads pages

The registry's fetcher identifies itself with a stable user agent, honors robots.txt, and reads only pages that are public without a login. Published files are fetched daily. Pages behind derived prices are refetched daily, and pages behind other derived facts weekly or more often.

Full rules are in sections 11 to 13 of the specification.
