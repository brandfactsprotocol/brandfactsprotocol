# Brand Facts Protocol Specification

**Version:** 2026-12-20 (v0.2 draft)
**Status:** Draft, open for comment

## 1. Purpose

AI applications, agents, and answer engines routinely make statements about brands. Today those statements are reconstructed from third-party pages and training data of unknown age. Brands have no standard way to put facts about themselves on the record in a form machines can read, date, and attribute.

BFP defines two things:

1. **The file.** A single machine-readable file of brand facts, served from the brand's own domain. Each fact is a discrete, sourced, timestamped claim. Sections 2 to 10 define the file. They are unchanged from version 2026-07-30, and a file that conforms to 2026-07-30 conforms to this version.
2. **The registry.** A public index of brand facts. Its facts come from what the brand publishes: the brand's file when there is one, and the public pages on the brand's own domain. Each fact read from a page carries the page URL, the fetch time, and the verbatim text that supports it. Sections 11 and 12 define registry records and the facts in them.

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
- A registry fact that carries `evidence` was read from the brand's page on the fetch date. Attribute it to the page ("Acme's website stated on 2026-12-20 that ...").
- Before relying on such a fact, a consumer MAY fetch `evidence.url` and confirm that `evidence.quote` still appears on the page.

## 9. What BFP is not

- Not a content index (that is a sitemap, or llms.txt).
- Not advertising inventory declaration (that is ads.txt).
- Not a ranking signal and not a guarantee any consumer uses the file.

## 10. Versioning

Spec versions are date-based. Files declare the version they target in `bfp_version`. Backwards-incompatible changes produce a new version date; consumers SHOULD accept any version they recognize.

## 11. Registry records

A registry serves one record per brand domain. A record uses the top-level fields of section 5 plus the fields below.

| Field | Required | Type | Description |
|---|---|---|---|
| `record_type` | yes | string | Always `"registry"` |
| `registry` | yes | string | URL of the registry that serves the record |
| `brand_file` | no | object | Present when the brand serves a conforming file (11.1) |

`signature` is not used in registry records. The brand's own signature stays on the brand's own file.

### 11.1 `brand_file` object

| Field | Required | Type | Description |
|---|---|---|---|
| `url` | yes | string | Location of the brand's file |
| `fetched` | yes | string | ISO 8601 timestamp of the registry's last successful fetch |
| `sha256` | yes | string | SHA-256 of the file bytes as fetched |

### 11.2 Where facts come from

- When a brand serves a conforming file, a registry includes its facts without change.
- A registry also reads facts from public pages on the brand's own domain (section 12).
- Publishing a conforming file is how a brand powers its own record. Domain control is the authentication, as in section 3. No account with the registry is required.

## 12. Facts read from brand pages

A fact read from a brand's page is a fact object (5.2) with these additional rules.

| Field | Required | Type | Description |
|---|---|---|---|
| `source` | yes | string | `"brand-site"`, or a citation URL for category `claims` |
| `evidence` | yes | object | Where the fact was read (12.1) |
| `first_seen` | no | string | ISO 8601 date the registry first recorded the fact |

### 12.1 `evidence` object

| Field | Required | Type | Description |
|---|---|---|---|
| `url` | yes | string | The page the fact was read from. The host MUST be the brand's domain of record or a subdomain of it |
| `fetched` | yes | string | ISO 8601 timestamp of the fetch |
| `quote` | yes | string | Verbatim text from the page that supports the statement |
| `content_sha256` | yes | string | SHA-256 of the page text the quote was checked against |

### 12.2 Rules

- `evidence.quote` MUST be a contiguous substring of the fetched page text after whitespace normalization. A registry MUST verify this in code before it serves the fact.
- A fact with no verifiable quote MUST NOT appear in a record.
- `statement` MUST assert only what the quote supports. It MUST NOT add a number, date, name, or qualifier that the quote does not contain.
- `as_of` is the date of the most recent fetch in which the quote appeared on the page. It records that the page said this on that date.
- When a later fetch of `evidence.url` succeeds and the quote no longer appears, the registry MUST remove the fact from the current record at its next update.
- A fact in category `pricing` stays in the record for as long as its quote appears on the page. It has no fixed expiry.
- A fact in category `claims` MUST meet section 4.2. The brand's page MUST link to the external authority, `source` MUST be that URL, and `evidence` MUST point to the brand's page. A third-party claim with no such link MUST NOT appear.
- Marketing language is excluded under the rule in section 5.2.
- `"source": "brand-declared"` MUST NOT be used for a fact read from a page. That value is reserved for facts the brand placed in its own file.

