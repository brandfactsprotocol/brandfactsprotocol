# Brand Facts Protocol Specification

**Version:** 2026-07-31 (v0.2 draft proposal)

**Status:** Draft, open for comment

## 1. Purpose

BFP defines a machine-readable statement of record that a brand publishes from
its own domain. This revision adds stable subjects, machine-defined properties,
typed JSON values, related entities, relationships, scope, and explicit
provenance so independent consumers can interpret the same file consistently.

The protocol remains suitable for a small publisher: a conforming file requires
only one brand and one fact. Publishers add entities and relationships when they
need to describe products, services, locations, or other parts of a catalog.

## 2. File location and transport

A conforming file MUST be served at:

```
https://{domain}/.well-known/brand-facts.json
```

Publishers MAY additionally serve the identical file at
`https://{domain}/brand-facts.json`. The `.well-known` location is canonical.

The file MUST be served with `Content-Type: application/json`, MUST be
retrievable without authentication, and MUST conform to the JSON Schema for the
declared `bfp_version`.

## 3. Publisher authentication

The serving origin establishes who published the file. The `brand.domain`
value MUST be a lowercase DNS name and MUST match the effective serving domain.
Consumers MUST perform this host check in addition to JSON Schema validation.

Domain publication authenticates the origin of the assertion. It does not, by
itself, certify a legal identity, an external identifier, or a third-party
claim.

## 4. Document model

The top-level object contains:

| Field | Required | Description |
|---|---|---|
| `bfp_version` | yes | Exact date-version targeted by the document |
| `updated` | yes | RFC 3339 timestamp of the latest document change |
| `brand` | yes | Publishing brand and its stable local ID |
| `entities` | no | Products, services, places, and other described entities |
| `facts` | yes | Machine-readable assertions about the brand or an entity |
| `relationships` | no | Directed links between declared subjects |

IDs are stable within the publisher's domain. A publisher MUST NOT reuse an ID
for a different logical brand, entity, fact, or relationship. IDs are compared
case-sensitively. Because this version is a full-snapshot protocol, withdrawn
IDs remain in the document permanently; a future version may define explicit
snapshot generations and safe compaction.

### 4.1 Brand

`brand.id`, `name`, `domain`, and `description` are required. The brand's ID is
a valid subject reference even though the brand is not repeated in `entities`.

Identifiers use open `{ "scheme", "value" }` pairs so standards can evolve
without changing the document shape. Consumers MUST interpret only schemes they
recognize and MUST preserve unknown schemes when forwarding a document.

### 4.2 Entities

Each entity has a stable ID, type, name, canonical HTTP(S) URL, lifecycle
status, and `as_of` confirmation time.
The initial entity types are:

- `organization`
- `brand`
- `product_family`
- `product`
- `variant`
- `service`
- `place`
- `storefront`
- `location`

An entity's `canonical_url` SHOULD identify the publisher's best public page
for that entity. `active` means the entity is currently represented by the
publisher. `discontinued` means the real-world entity remains part of the
publisher's historical catalog but is no longer newly offered. `withdrawn`
retracts the published record without asserting that the real-world entity
ceased to exist. Consumers MUST NOT present a withdrawn entity as current.
Status may change while the stable ID is retained.
`withdrawn` is terminal; publishing the entity again requires a new ID.

### 4.3 Facts

Every fact contains:

- a stable `id`;
- a `subject` equal to `brand.id` or an `entities[].id`;
- an absolute-URI `property` with externally defined semantics;
- a required JSON `value` carrying the machine-readable value;
- a human-readable `statement` that does not override `property` or `value`;
- an `active` or `withdrawn` lifecycle `status`;
- an RFC 3339 `as_of` confirmation timestamp; and
- a `provenance` object.

A fact ID identifies a logical `(subject, property, scope)` slot. Its `value`,
`statement`, timestamps, validity, and provenance may change while that identity
remains the same. An active fact may become withdrawn, but withdrawal is
terminal. A change to subject, property, or scope—or publishing a withdrawn
slot again—requires a new fact ID. Multiple fact IDs MAY use the same slot when
they intentionally preserve distinct provenance; consumers MUST NOT silently
collapse such facts.

Properties SHOULD use established vocabularies where their semantics match.
Protocol-specific properties MAY be defined under a BFP URI, and publishers MAY
use a URI they control for extensions. Consumers MUST NOT infer a property's
semantics from `category` or `statement` when the property is unknown.

`category` is an optional discovery aid and is not the fact's semantic type.

`valid_from` and `valid_until` describe when the asserted value applies.
`expires` describes when a consumer should refresh or stop relying on it.
When both ends are present, `valid_until` MUST be later than `valid_from`.
`expires`, when present, MUST be later than `as_of`.

Tombstones remain in the document permanently with `status: "withdrawn"`.
Omission alone does not communicate withdrawal.

`scope.markets` contains two-letter uppercase market identifiers, normally ISO
3166-1 alpha-2 country codes. `scope.languages` uses a constrained language-tag
syntax consisting of a two-to-eight-letter primary subtag followed by optional
one-to-eight-character alphanumeric subtags. Assignment and richer BCP 47
semantics are outside schema validation. Absence of scope means the publisher
declares no more specific market or language restriction.

### 4.4 Relationships

A relationship is a directed assertion from one declared subject to another.
`from` and `to` MUST resolve to `brand.id` or an `entities[].id`. The `type`
MUST be an absolute URI. Relationships carry lifecycle `status`, optional
`valid_from` and `valid_until` bounds, and the same scope and provenance model
as facts. A relationship that no longer applies remains in the document with
`status: "withdrawn"` permanently; omission alone does not communicate
withdrawal. `active` means the directed assertion currently applies;
`withdrawn` means the publisher retracts or ends it. Status may change while
the relationship ID and endpoints remain stable.

A relationship ID identifies one stable `(from, type, to, scope)` slot. Its
status, timestamps, and provenance may change without changing that identity.
Changing any member of the identity tuple requires a new relationship ID; the
old relationship remains permanently with `status: "withdrawn"`. Withdrawal is
terminal; re-establishing the same tuple requires a new relationship ID.

## 5. Provenance

Provenance has two explicit classes:

- `publisher`: the publisher makes the assertion about its own affairs;
- `citation`: the assertion depends on an external authority.

A `citation` provenance object MUST contain at least one fetchable HTTP(S)
`evidence_urls` entry. A publisher assertion MAY include evidence URLs and
SHOULD do so when a stable supporting page exists.

Evidence URLs are evidence locations, not proof that a consumer has verified
their content. Consumers SHOULD retain the URL and retrieval time when they
fetch supporting material.

Publishers MUST use DNS hostnames rather than literal IP addresses in web URLs.
This version's URL profile excludes a trailing DNS root dot and limits an
explicit port to one through five decimal digits. URI schemes are
case-insensitive.
Consumers MUST still resolve hostnames and redirect targets defensively and
reject destinations in loopback, private, link-local, unspecified, multicast,
and other non-global address classes before making a request.

## 6. Conformance

Schema validation is necessary but not sufficient. Conforming validators MUST
enable the Draft 2020-12 format-assertion vocabulary. This version accepts RFC
3339 timestamps without leap seconds and with no more than millisecond
fractional precision so all required temporal comparisons have consistent
implementation behavior. Uppercase and lowercase `T` and `Z` are accepted.

A conforming publisher MUST
also satisfy these document-level rules:

1. brand, entity, fact, and relationship IDs are unique in their namespaces;
2. every fact subject and relationship endpoint resolves locally;
3. every entity, fact, and relationship confirmation time is no later than the document's `updated` time;
4. fact and relationship temporal bounds are ordered;
5. an expiry is later than the fact's confirmation time; and
6. `brand.domain` matches the effective serving domain; and
7. HTTP(S) URLs satisfy this version's DNS-hostname and port profile.

Consumers MUST reject an unsupported `bfp_version` rather than validating it
against a different version's schema.

## 7. MCP binding (optional)

A publisher MAY expose the same facts through a Model Context Protocol server.
The following names are an informative interoperability convention, not a
separate conformance target in this version:

- `brand_facts_get` — return the full file;
- `brand_facts_search(query)` — return matching facts and their subjects; and
- `brand_facts_categories` — return categories present.

The static file remains canonical. If MCP data conflicts with the static file,
consumers SHOULD prefer the static file.

## 8. Signatures (reserved)

This version does not define or accept a `signature` member. A future version
may restore signatures after canonical bytes, algorithms, key selection, and
verification behavior are specified as an interoperable contract. The
2026-07-30 signature field remains available only to documents declaring that
older version.

## 9. Consumer guidance

- Attribute publisher facts as the publisher's statements when the distinction matters.
- Prefer newer `as_of` values within the same stable fact identity.
- Treat expired facts as stale rather than silently deleting them.
- Respect HTTP cache headers and compare `updated` before reprocessing a document.
- Treat a fetch failure as unknown availability, not proof that the file is absent.
- Bound response bytes, redirects, parsing depth, and processing time.
- Before dereferencing any URL supplied by a BFP document, reject loopback,
  private, link-local, multicast, and cloud-metadata destinations after DNS
  resolution and after every redirect.
- Preserve unknown properties and identifiers when relaying documents.

## 10. Versioning and compatibility

Versions are date-based. A file declares the exact version it targets in
`bfp_version`, and that value is constrained by the version's JSON Schema.

This proposal is backwards-incompatible with 2026-07-30 because it requires
stable brand IDs and machine-readable fact subjects, properties, values, and
provenance. The 2026-07-30 specification and schema remain valid for documents
that declare that version. Consumers SHOULD accept every version they
explicitly recognize and MUST NOT reinterpret an older document as this version.
