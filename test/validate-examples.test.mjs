import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";

import {
  createSchemaValidator,
  validateDocument,
} from "../scripts/validate-examples.mjs";

const examplePath = resolve(
  "examples/acme-coffee.2026-07-31.brand-facts.json",
);
const legacyExamplePath = resolve("examples/themobian.ai.brand-facts.json");

async function fixture() {
  return JSON.parse(await readFile(examplePath, "utf8"));
}

test("the worked example satisfies schema and document rules", async () => {
  const document = await fixture();
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), []);
});

test("the README minimal example satisfies the current schema", async () => {
  const readme = await readFile(resolve("README.md"), "utf8");
  const match = readme.match(/## Minimal example\s+```json\s+([\s\S]*?)```/);
  assert.notEqual(match, null, "README must contain a JSON minimal example");
  const document = JSON.parse(match[1]);
  assert.equal(document.bfp_version, "2026-07-31");
  const validateSchema = await createSchemaValidator("2026-07-31");
  assert.deepEqual(await validateDocument(document, validateSchema), []);
});

test("the 2026-07-30 example remains validated by its declared schema", async () => {
  const document = JSON.parse(await readFile(legacyExamplePath, "utf8"));
  const validateSchema = await createSchemaValidator(document.bfp_version);
  assert.deepEqual(await validateDocument(document, validateSchema), []);
});

test("unresolved subjects are rejected", async () => {
  const document = await fixture();
  document.facts[0].subject = "product:missing";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "fact fact:founded has unknown subject: product:missing",
  ]);
});

test("duplicate entity IDs are rejected", async () => {
  const document = await fixture();
  document.entities.push({ ...document.entities[0] });
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "duplicate subject id: product:house-subscription",
  ]);
});

test("citation provenance requires an evidence URL", async () => {
  const document = await fixture();
  document.facts[0].provenance = { type: "citation" };
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "document does not satisfy the 2026-07-31 JSON Schema",
  ]);
});

test("invalid validity windows are rejected", async () => {
  const document = await fixture();
  document.facts[0].valid_from = "2026-08-01T00:00:00Z";
  document.facts[0].valid_until = "2026-07-31T00:00:00Z";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "fact fact:founded valid_until must be later than valid_from",
  ]);
});

test("leap-second timestamps are outside this version's temporal profile", async () => {
  const document = await fixture();
  document.facts[0].as_of = "2016-12-31T23:59:60Z";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "document does not satisfy the 2026-07-31 JSON Schema",
  ]);
});

test("sub-millisecond timestamps are outside this version's temporal profile", async () => {
  const document = await fixture();
  document.facts[0].as_of = "2026-07-31T09:00:00.0001Z";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "document does not satisfy the 2026-07-31 JSON Schema",
  ]);
});

test("lowercase RFC 3339 separators are accepted", async () => {
  const document = await fixture();
  document.facts[0].as_of = "2026-07-31t09:00:00z";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), []);
});

test("mixed-case web URL schemes are accepted", async () => {
  const document = await fixture();
  document.entities[0].canonical_url = "HTTPS://acmecoffee.example/subscriptions";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), []);
});

test("citation evidence must use a fetchable web URL", async () => {
  const document = await fixture();
  document.facts[0].provenance = {
    type: "citation",
    evidence_urls: ["urn:isbn:9780140328721"],
  };
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "document does not satisfy the 2026-07-31 JSON Schema",
  ]);
});

test("invalid relationship validity windows are rejected", async () => {
  const document = await fixture();
  document.relationships[0].valid_from = "2026-08-01T00:00:00Z";
  document.relationships[0].valid_until = "2026-07-31T00:00:00Z";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "relationship relationship:house-subscription-brand valid_until must be later than valid_from",
  ]);
});

test("confirmation timestamps cannot postdate the document", async () => {
  const document = await fixture();
  document.facts[0].as_of = "2026-08-01T00:00:00Z";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "fact fact:founded as_of must not be later than updated",
  ]);
});

test("malformed web URLs are rejected", async () => {
  const document = await fixture();
  document.entities[0].canonical_url = "https://:443/";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "document does not satisfy the 2026-07-31 JSON Schema",
  ]);
});

test("empty DNS labels are rejected", async () => {
  const document = await fixture();
  document.entities[0].canonical_url = "https://a..b/";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "entity product:house-subscription has invalid canonical_url",
  ]);
});

test("a trailing DNS root dot is outside this version's URL profile", async () => {
  const document = await fixture();
  document.entities[0].canonical_url = "https://example.com./subscriptions";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "document does not satisfy the 2026-07-31 JSON Schema",
  ]);
});

test("ports longer than five digits are outside this version's URL profile", async () => {
  const document = await fixture();
  document.entities[0].canonical_url = "https://example.com:00000080/subscriptions";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "document does not satisfy the 2026-07-31 JSON Schema",
  ]);
});

test("HTTP brand contacts use the web URL profile", async () => {
  const document = await fixture();
  document.brand.contact = "http://127.0.0.1/contact";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "brand has invalid contact web URL",
  ]);
});

test("non-web brand contact URIs remain valid", async () => {
  const document = await fixture();
  document.brand.contact = "mailto:hello@acmecoffee.example";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), []);
});

test("HTTP fact properties use the web URL profile", async () => {
  const document = await fixture();
  document.facts[0].property = "https://a..b/property";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "fact fact:founded has invalid property web URL",
  ]);
});

test("HTTP relationship types use the web URL profile", async () => {
  const document = await fixture();
  document.relationships[0].type = "http://127.0.0.1/type";
  const validateSchema = await createSchemaValidator();
  assert.deepEqual(await validateDocument(document, validateSchema), [
    "relationship relationship:house-subscription-brand has invalid type web URL",
  ]);
});

for (const address of [
  "127.0.0.1",
  "100.100.100.200",
  "203.0.113.10",
  "[::1]",
  "[fec0::1]",
]) {
  test(`literal IP evidence address ${address} is rejected`, async () => {
    const document = await fixture();
    document.facts[0].provenance = {
      type: "citation",
      evidence_urls: [`http://${address}/evidence`],
    };
    const validateSchema = await createSchemaValidator();
    assert.deepEqual(await validateDocument(document, validateSchema), [
      "fact fact:founded has invalid evidence URL",
    ]);
  });
}
