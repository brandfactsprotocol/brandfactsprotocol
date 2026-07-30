# Brand Facts Protocol Specification

**Version:** 2026-07-30 (v0.1 draft)
**Status:** Draft, open for comment

## 1. Purpose

AI applications, agents, and answer engines routinely make statements about brands. Today those statements are reconstructed from scraped marketing copy, third-party pages, and training data of unknown age. Brands have no standard way to put facts about themselves on the record in a form machines can read, date, and attribute.

BFP defines a single machine-readable file of brand facts, served from the brand's own domain. Each fact is a discrete, sourced, timestamped claim.

## 2. File location

A conforming file MUST be served at:

```
https://{domain}/.well-known/brand-facts.json
```

Publishers MAY additionally serve the identical file at `https://{domain}/brand-facts.json`. The `.well-known` location is canonical.

The file MUST be served with `Content-Type: application/json` and MUST be retrievable without authentication.

## 3. Authentication model

Domain control is the authentication. Only the party controlling `{domain}` can serve `{domain}/.well-known/brand-facts.json`, so the file's location establishes who is speaking. Consumers SHOULD treat facts in the file as statements the brand makes about itself, on the record, from its domain of record.

BFP v0.1 requires no third-party certification. Cryptographic signatures are optional (section 7).

## 4. Fact classes

**4.1 First-party facts.** Facts about the brand's own affairs: identity, founding, ownership, products, pricing, leadership, locations, contact. The brand is the authoritative source for these. `"source": "brand-declared"` is sufficient.

**4.2 Third-party claims.** Facts whose truth depends on an external party: awards, rankings, certifications, ratings, "#1 in X" claims. Declaration is NOT sufficient. Each third-party claim MUST carry a `source` that is a resolvable URL to the external authority. A third-party claim without such a citation MUST NOT appear in the file.

## 5. File format

Top-level object:

| Field | Required | Type | Description |
|---|---|---|---|
| `bfp_version` | yes | string | Spec version, date-based (`"2026-07-30"`) |
| `updated` | yes | string | ISO 8601 timestamp of last change to the file |
| `brand` | yes | object | The publishing entity (5.1) |
| `facts` | yes | array | Fact objects (5.2) |
| `signature` | no | string | Detached JWS over the canonical file (7) |

### 5.1 `brand` object

| Field | Required | Type | Description |
|---|---|---|---|
| `name` | yes | string | Common brand name |
| `domain` | yes | string | Domain of record; MUST match the serving domain |
| `description` | yes | string | One-sentence description |
| `legal_name` | no | string | Registered legal entity name |
| `identifiers` | no | object | External identifiers (`ticker`, `lei`, `duns`, `wikidata`) |
| `contact` | no | string | Email or URL for corrections |

### 5.2 Fact object

| Field | Required | Type | Description |
|---|---|---|---|
| `id` | yes | string | Stable identifier, unique within the file |
| `category` | yes | string | One of: `identity`, `products`, `pricing`, `leadership`, `locations`, `history`, `contact`, `claims` |
| `statement` | yes | string | The fact as one plain-language sentence |
| `as_of` | yes | string | ISO 8601 date the fact was last confirmed true |
| `source` | yes | string | `"brand-declared"` (first-party facts only) or a citation URL (required for `claims`) |
| `value` | no | any | Structured value for machine use (number, object) |
| `expires` | no | string | ISO 8601 date after which the fact should not be relied on |
| `language` | no | string | BCP 47 tag; default `en` |

Rules:

- Every fact in category `claims` MUST have a URL `source`.
- `statement` MUST be a factual assertion, not marketing language. "Acme was founded in 2012" conforms; "Acme is the world's most loved roaster" does not, unless it is a cited third-party claim.
- `as_of` is a confirmation date, not a publication date. Republishing the file with a fresh `updated` does not refresh `as_of`.

## 6. MCP binding (optional)

A publisher MAY expose the same facts through a Model Context Protocol server. A conforming BFP MCP server implements:

- `brand_facts_get` — return the full file
- `brand_facts_search(query)` — return matching facts
- `brand_facts_categories` — return categories present

The static file remains canonical. A consumer that receives conflicting data from the MCP server and the static file SHOULD prefer the static file.

## 7. Signatures (optional)

A publisher MAY include a detached JWS (RFC 7797) over the file with `signature` omitted, using a key published at `https://{domain}/.well-known/bfp-jwks.json`. Signatures allow facts to be redistributed with provenance intact. Absence of a signature does not affect conformance.

## 8. Consumer guidance

- Attribute brand-declared facts as the brand's own statements ("according to Acme, ...") when the distinction matters.
- Prefer facts with newer `as_of` dates; treat expired facts as historical.
- Cache respecting standard HTTP headers; the file changes when `updated` changes.
- A fetch failure is not the absence of a file.

## 9. What BFP is not

- Not a crawl-control mechanism (that is robots.txt).
- Not a content index (that is a sitemap, or llms.txt).
- Not advertising inventory declaration (that is ads.txt).
- Not a ranking signal and not a guarantee any consumer uses the file.

## 10. Versioning

Spec versions are date-based. Files declare the version they target in `bfp_version`. Backwards-incompatible changes produce a new version date; consumers SHOULD accept any version they recognize.
