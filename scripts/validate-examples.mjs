import { readFile, readdir } from "node:fs/promises";
import { isIP } from "node:net";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import {
  registerSchema,
  setShouldValidateFormat,
  validate,
} from "@hyperjump/json-schema/draft-2020-12";
import "@hyperjump/json-schema/formats";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const schemaPaths = new Map([
  ["2026-07-30", resolve(root, "schema/brand-facts.schema.json")],
  ["2026-07-31", resolve(root, "schema/2026-07-31/brand-facts.schema.json")],
]);
let schemaValidatorsPromise;

function duplicateValues(values) {
  const seen = new Set();
  const duplicates = new Set();
  for (const value of values) {
    if (seen.has(value)) duplicates.add(value);
    seen.add(value);
  }
  return [...duplicates];
}

function isValidWebHostname(hostname) {
  if (isIP(hostname.replace(/^\[|\]$/g, "")) !== 0) return false;
  if (hostname.length > 253) return false;
  return hostname.split(".").every(
    (label) =>
      label.length <= 63 &&
      /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/.test(label),
  );
}

function isFetchableWebUrl(value) {
  try {
    const parsed = new URL(value);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      isValidWebHostname(parsed.hostname) &&
      parsed.username === "" &&
      parsed.password === ""
    );
  } catch {
    return false;
  }
}

function hasInvalidWebUrlProfile(value) {
  return /^[Hh][Tt][Tt][Pp][Ss]?:/.test(value) && !isFetchableWebUrl(value);
}

export async function validateDocument(document, validateSchema) {
  const errors = [];
  const schemaResult = await validateSchema(document);
  if (!schemaResult.valid) {
    errors.push(`document does not satisfy the ${document.bfp_version} JSON Schema`);
    return errors;
  }

  if (document.bfp_version !== "2026-07-31") return errors;

  const subjects = [document.brand.id, ...(document.entities ?? []).map(({ id }) => id)];
  for (const duplicate of duplicateValues(subjects)) {
    errors.push(`duplicate subject id: ${duplicate}`);
  }
  for (const duplicate of duplicateValues(document.facts.map(({ id }) => id))) {
    errors.push(`duplicate fact id: ${duplicate}`);
  }
  for (const duplicate of duplicateValues(
    (document.relationships ?? []).map(({ id }) => id),
  )) {
    errors.push(`duplicate relationship id: ${duplicate}`);
  }

  const subjectIds = new Set(subjects);
  const updatedAt = Date.parse(document.updated);
  if (
    document.brand.contact !== undefined &&
    hasInvalidWebUrlProfile(document.brand.contact)
  ) {
    errors.push("brand has invalid contact web URL");
  }
  for (const entity of document.entities ?? []) {
    if (!isFetchableWebUrl(entity.canonical_url)) {
      errors.push(`entity ${entity.id} has invalid canonical_url`);
    }
    if (Date.parse(entity.as_of) > updatedAt) {
      errors.push(`entity ${entity.id} as_of must not be later than updated`);
    }
  }
  for (const fact of document.facts) {
    if (hasInvalidWebUrlProfile(fact.property)) {
      errors.push(`fact ${fact.id} has invalid property web URL`);
    }
    if (!subjectIds.has(fact.subject)) {
      errors.push(`fact ${fact.id} has unknown subject: ${fact.subject}`);
    }
    if (Date.parse(fact.as_of) > updatedAt) {
      errors.push(`fact ${fact.id} as_of must not be later than updated`);
    }
    if (
      fact.valid_from !== undefined &&
      fact.valid_until !== undefined &&
      Date.parse(fact.valid_until) <= Date.parse(fact.valid_from)
    ) {
      errors.push(`fact ${fact.id} valid_until must be later than valid_from`);
    }
    if (
      fact.expires !== undefined &&
      Date.parse(fact.expires) <= Date.parse(fact.as_of)
    ) {
      errors.push(`fact ${fact.id} expires must be later than as_of`);
    }
    for (const evidenceUrl of fact.provenance.evidence_urls ?? []) {
      if (!isFetchableWebUrl(evidenceUrl)) {
        errors.push(`fact ${fact.id} has invalid evidence URL`);
      }
    }
  }

  for (const relationship of document.relationships ?? []) {
    if (hasInvalidWebUrlProfile(relationship.type)) {
      errors.push(`relationship ${relationship.id} has invalid type web URL`);
    }
    if (Date.parse(relationship.as_of) > updatedAt) {
      errors.push(
        `relationship ${relationship.id} as_of must not be later than updated`,
      );
    }
    if (!subjectIds.has(relationship.from)) {
      errors.push(
        `relationship ${relationship.id} has unknown from subject: ${relationship.from}`,
      );
    }
    if (!subjectIds.has(relationship.to)) {
      errors.push(
        `relationship ${relationship.id} has unknown to subject: ${relationship.to}`,
      );
    }
    if (
      relationship.valid_from !== undefined &&
      relationship.valid_until !== undefined &&
      Date.parse(relationship.valid_until) <= Date.parse(relationship.valid_from)
    ) {
      errors.push(
        `relationship ${relationship.id} valid_until must be later than valid_from`,
      );
    }
    for (const evidenceUrl of relationship.provenance.evidence_urls ?? []) {
      if (!isFetchableWebUrl(evidenceUrl)) {
        errors.push(`relationship ${relationship.id} has invalid evidence URL`);
      }
    }
  }
  return errors;
}

async function createSchemaValidators() {
  schemaValidatorsPromise ??= (async () => {
    setShouldValidateFormat(true);
    const validators = new Map();
    for (const [version, schemaPath] of schemaPaths) {
      const schema = JSON.parse(await readFile(schemaPath, "utf8"));
      registerSchema(schema, schema.$id);
      validators.set(version, await validate(schema.$id));
    }
    return validators;
  })();
  return schemaValidatorsPromise;
}

export async function createSchemaValidator(version = "2026-07-31") {
  const validators = await createSchemaValidators();
  const validator = validators.get(version);
  if (validator === undefined) throw new Error(`unsupported bfp_version: ${version}`);
  return validator;
}

async function main() {
  const exampleDirectory = resolve(root, "examples");
  const exampleNames = (await readdir(exampleDirectory)).filter((name) =>
    name.endsWith(".json"),
  );
  if (exampleNames.length === 0) {
    throw new Error("no JSON examples found");
  }

  let failed = false;
  for (const name of exampleNames) {
    const document = JSON.parse(await readFile(resolve(exampleDirectory, name), "utf8"));
    let errors;
    try {
      const validateSchema = await createSchemaValidator(document.bfp_version);
      errors = await validateDocument(document, validateSchema);
    } catch (error) {
      errors = [error.message];
    }
    if (errors.length > 0) {
      failed = true;
      console.error(`${name}:`);
      for (const error of errors) console.error(`  - ${error}`);
    } else {
      console.log(`${name}: valid`);
    }
  }
  if (failed) process.exitCode = 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main();
}
