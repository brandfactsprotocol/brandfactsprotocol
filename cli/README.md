# brandfacts

Command line tool for the [Brand Facts Registry](https://thebrandfacts.ai) and the [Brand Facts Protocol](https://brandfactsprotocol.ai).

```
npx brandfacts stripe.com
npx brandfacts "Mobian"
npx brandfacts facts "AWS Quick" --product
npx brandfacts products allbirds.com
npx brandfacts products keyword wool slippers
npx brandfacts search insurance
npx brandfacts search aws
npx brandfacts facts stripe.com --json
```

Each fact is a quote from the brand's own site, with the page it was read from.

## Commands

| Command | What it does | Key |
|---|---|---|
| `bfp <domain or brand>` | Facts for one record (same as `bfp facts`) | No |
| `bfp facts <domain or brand>` | Facts for one record | No |
| `bfp facts <value> --include domain,ai_visibility,ad_creative` | Adds extra data to the record | Yes |
| `bfp products keyword <words>` | Store products that match the words; `--in <brand>` searches one store | No |
| `bfp search <term>` | Brands by name, domain or keyword | No |
| `bfp history <domain or brand>` | Versions of a record | Yes |
| `bfp usage` | Brands used this month | Yes |
| `bfp validate <domain or file>` | Validates a brand-facts.json | No |
| `bfp init [file]` | Writes a starter brand-facts.json | No |

`--json` prints the API response. `--product` treats the value as a product name. The `brandfacts` command is the same as `bfp`.

## Key

Facts and search work with no key at 10 lookups a minute. A free key raises the limit and adds history and extra data. Get one at https://thebrandfacts.ai/console/ and set it:

```
export BRANDFACTS_KEY=bf_live_...
```

API reference: https://thebrandfacts.ai/docs
