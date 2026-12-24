#!/usr/bin/env node
// Brand Facts Protocol CLI - https://brandfactsprotocol.ai
const fs = require('fs'), path = require('path'), os = require('os');

const CATS = ['identity','products','pricing','leadership','locations','history','contact','claims'];
// One GET that works on every Node from 12 up: fetch when the runtime has it, the https module when it does not.
function get(u, headers, ms, hops) {
  if (typeof fetch === 'function' && typeof AbortSignal !== 'undefined' && AbortSignal.timeout) return fetch(u, { headers: headers || {}, redirect: 'follow', signal: AbortSignal.timeout(ms || 40000) });
  return new Promise((resolve, reject) => {
    const url = new URL(String(u));
    if (url.protocol !== 'https:') return reject(new Error('https only'));
    const req = require('https').get(url, { headers: headers || {}, timeout: ms || 40000 }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location && (hops || 0) < 5) { res.resume(); return resolve(get(new URL(res.headers.location, url), headers, ms, (hops || 0) + 1)); }
      const chunks = []; res.on('data', c => chunks.push(c)); res.on('error', reject);
      res.on('end', () => { const text = Buffer.concat(chunks).toString('utf8'); resolve({ status: res.statusCode, ok: res.statusCode >= 200 && res.statusCode < 300, headers: { get: k => res.headers[String(k).toLowerCase()] || null }, text: async () => text, json: async () => JSON.parse(text) }); });
    });
    req.on('timeout', () => req.destroy(new Error('timeout'))); req.on('error', reject);
  });
}
const REPO = 'https://github.com/brandfactsprotocol/brandfactsprotocol';

function validateDoc(d) {
  const errs = [];
  const req = (o, k, t, where) => {
    if (o[k] === undefined || o[k] === null) { errs.push(`${where}: missing required field "${k}"`); return false; }
    if (t && typeof o[k] !== t) { errs.push(`${where}: "${k}" must be a ${t}`); return false; }
    return true;
  };
  if (typeof d !== 'object' || Array.isArray(d)) return ['root: must be a JSON object'];
  req(d, 'bfp_version', 'string', 'root') && !/^\d{4}-\d{2}-\d{2}$/.test(d.bfp_version) && errs.push('root: bfp_version must be a date-based version like "2026-07-30"');
  req(d, 'updated', 'string', 'root');
  if (req(d, 'brand', 'object', 'root')) {
    ['name','domain','description'].forEach(k => req(d.brand, k, 'string', 'brand'));
  }
  if (req(d, 'facts', undefined, 'root')) {
    if (!Array.isArray(d.facts) || d.facts.length === 0) errs.push('facts: must be a non-empty array');
    else d.facts.forEach((f, i) => {
      const w = `facts[${i}]`;
      ['id','category','statement','as_of','source'].forEach(k => req(f, k, 'string', w));
      if (f.category && !CATS.includes(f.category)) errs.push(`${w}: category "${f.category}" not one of ${CATS.join('|')}`);
      if (f.category === 'claims' && f.source && !/^https?:\/\//.test(f.source))
        errs.push(`${w}: third-party claims require a citation URL source, got "${f.source}"`);
      if (f.category !== 'claims' && f.source && f.source !== 'brand-declared' && !/^https?:\/\//.test(f.source))
        errs.push(`${w}: source must be "brand-declared" or a URL`);
      if (f.as_of && !/^\d{4}-\d{2}-\d{2}$/.test(f.as_of)) errs.push(`${w}: as_of must be an ISO date (YYYY-MM-DD)`);
    });
    const ids = (d.facts || []).map(f => f.id).filter(Boolean);
    if (new Set(ids).size !== ids.length) errs.push('facts: ids must be unique');
  }
  return errs;
}

async function load(target) {
  if (/^https?:\/\//.test(target) || !fs.existsSync(target)) {
    let base = target.replace(/^https?:\/\//, '').replace(/\/.*$/, '');
    for (const u of [`https://${base}/.well-known/brand-facts.json`, `https://${base}/brand-facts.json`]) {
      try {
        const r = await get(u);
        if (r.ok) return { url: u, doc: await r.json() };
      } catch (e) { /* try next */ }
    }
    throw new Error(`no brand-facts.json found at https://${base}/.well-known/brand-facts.json or /brand-facts.json`);
  }
  return { url: target, doc: JSON.parse(fs.readFileSync(target, 'utf8')) };
}

function starPrompt() {
  try {
    const dir = path.join(os.homedir(), '.config', 'bfp');
    const state = path.join(dir, 'state.json');
    if (fs.existsSync(state) || !process.stdin.isTTY || !process.stdout.isTTY) return Promise.resolve();
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(state, JSON.stringify({ prompted: new Date().toISOString() }));
    return new Promise(res => {
      process.stdout.write(`\nSupport the project? Star ${REPO} [y/N] `);
      process.stdin.resume();
      process.stdin.once('data', d => {
        process.stdin.pause();
        if (String(d).trim().toLowerCase() === 'y') {
          const { execFileSync } = require('child_process');
          try {
            execFileSync('gh', ['api', '-X', 'PUT', '/user/starred/brandfactsprotocol/brandfactsprotocol'], { stdio: 'ignore' });
            console.log('Starred. Thank you.');
          } catch (e) { console.log(`Open ${REPO} and star it there.`); }
        }
        res();
      });
    });
  } catch (e) { return Promise.resolve(); }
}

const STARTER = {
  bfp_version: '2026-07-30',
  updated: new Date().toISOString(),
  brand: { name: 'Your Brand', domain: 'yourbrand.example', description: 'One-sentence description.' },
  facts: [
    { id: 'founded', category: 'history', statement: 'Your Brand was founded in YYYY.', as_of: new Date().toISOString().slice(0, 10), source: 'brand-declared' }
  ]
};

// Registry lookups: https://thebrandfacts.ai/docs
const API = (process.env.BRANDFACTS_API || 'https://thebrandfacts.ai').replace(/\/+$/, '');

function parseArgs(list) {
  const pos = [], opt = {};
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    if (a === '--json') opt.json = true;
    else if (a === '--brand' || a === '--product' || a === '--domain') opt.by = a.slice(2);
    else if (a === '--include' || a === '--limit' || a === '--version' || a === '--key') opt[a.slice(2)] = list[++i];
    else if (a.startsWith('--include=') || a.startsWith('--limit=') || a.startsWith('--version=') || a.startsWith('--key=')) { const k = a.slice(2, a.indexOf('=')); opt[k] = a.slice(a.indexOf('=') + 1); }
    else pos.push(a);
  }
  return { pos, opt };
}

// A value with a dot and no space is a domain. Anything else is a brand name unless --product is set.
function lookupParam(value, by) {
  if (by) return by;
  return /^[^\s/]+\.[a-z]{2,}(~[a-z0-9-]+)?$/i.test(value.replace(/^https?:\/\//, '').replace(/\/.*$/, '')) ? 'domain' : 'brand';
}

async function call(pathname, params, opt) {
  const u = new URL(API + pathname);
  for (const k of Object.keys(params)) if (params[k] !== undefined && params[k] !== '') u.searchParams.set(k, params[k]);
  const key = opt.key || process.env.BRANDFACTS_KEY || '';
  const headers = { accept: 'application/json', 'user-agent': 'brandfacts-cli' };
  if (key) headers.authorization = 'Bearer ' + key;
  let res;
  try { res = await get(u, headers, 40000); }
  catch (e) { throw new Error('the registry could not be reached'); }
  let body = null;
  try { body = await res.json(); } catch (e) { body = null; }
  if (!res.ok) {
    const err = body && body.error ? body.error : {};
    let msg = `${res.status} ${err.code || 'error'}: ${err.message || 'the request failed'}`;
    if (Array.isArray(err.suggestions) && err.suggestions.length) msg += '\nClosest records: ' + err.suggestions.map(x => (x.name || x.record || x) + (x.domain ? ` (${x.domain})` : '')).join(', ');
    if (res.status === 401) msg += '\nSet BRANDFACTS_KEY. Get a free key at https://thebrandfacts.ai/console/';
    if (res.status === 429 && res.headers.get('retry-after')) msg += `\nRetry after ${res.headers.get('retry-after')} seconds.`;
    throw new Error(msg);
  }
  return body;
}

function printRecord(d) {
  console.log(`${d.name}  ${d.record || d.domain}`);
  console.log(`${d.fact_count} facts, read ${d.read_on}${d.parent && d.parent.name ? ', product of ' + d.parent.name : ''}`);
  if (d.summary) console.log('\n' + d.summary);
  let section = null;
  for (const f of d.facts || []) {
    if (f.section !== section) { section = f.section; console.log('\n' + String(section || 'Facts').toUpperCase()); }
    console.log(`  ${f.label ? f.label + ': ' : ''}${f.statement}`);
    if (f.source) console.log(`    source: ${f.source}`);
  }
  for (const k of ['domain_attributes', 'ai_visibility', 'ad_creative']) if (d[k]) { console.log('\n' + k.toUpperCase()); console.log(JSON.stringify(d[k], null, 2).split('\n').map(l => '  ' + l).join('\n')); }
  if (d.page) console.log('\n' + d.page);
}

async function registry(cmd, rest) {
  const { pos, opt } = parseArgs(rest);
  const value = pos.join(' ').trim();
  if (cmd === 'usage') {
    const d = await call('/v1/usage', {}, opt);
    if (opt.json) return console.log(JSON.stringify(d, null, 2));
    console.log(`${d.brands_used} of ${d.brands_limit} brands used this month (${d.plan || 'free'} plan)`);
    for (const r of d.requests_by_day || []) console.log(`  ${r.day}  ${r.requests} requests`);
    return;
  }
  if (!value) throw new Error(`give a ${cmd === 'search' ? 'search term' : 'domain, brand name or product name'}`);
  if (cmd === 'search') {
    const d = await call('/v1/search', { q: value, limit: opt.limit }, opt);
    if (opt.json) return console.log(JSON.stringify(d, null, 2));
    if (!d.results || !d.results.length) return console.log('No record matches.');
    for (const r of d.results) console.log(`${r.name}  ${r.record || r.domain}  ${r.type}${r.parent && r.parent.name ? ' of ' + r.parent.name : ''}`);
    return;
  }
  const by = lookupParam(value, opt.by);
  const params = { [by]: by === 'domain' ? value.replace(/^https?:\/\//, '').replace(/\/.*$/, '') : value };
  if (cmd === 'history') {
    const d = await call('/v1/history', Object.assign(params, { version: opt.version }), opt);
    if (opt.json || opt.version) return console.log(JSON.stringify(d, null, 2));
    console.log(d.record);
    for (const v of d.versions || []) console.log(`  v${v.version}  ${String(v.recorded_at || '').slice(0, 10)}  ${v.event}  ${v.fact_count} facts`);
    return;
  }
  const d = await call('/v1/facts', Object.assign(params, { include: opt.include }), opt);
  if (opt.json) console.log(JSON.stringify(d, null, 2)); else printRecord(d);
}

(async () => {
  const [cmd, target] = process.argv.slice(2);
  // A first word that is not a command is a lookup: `brandfacts stripe.com` is `brandfacts facts stripe.com`.
  const bare = cmd && !['facts', 'search', 'history', 'usage', 'validate', 'init', 'help', '--help', '-h'].includes(cmd) && !cmd.startsWith('-');
  if (bare || ['facts', 'search', 'history', 'usage'].includes(cmd)) {
    try { await registry(bare ? 'facts' : cmd, process.argv.slice(bare ? 2 : 3)); }
    catch (e) { console.error('error: ' + e.message); process.exitCode = 1; }
    return;
  }
  if (cmd === 'validate' && target) {
    try {
      const { url, doc } = await load(target);
      const errs = validateDoc(doc);
      if (errs.length) { console.error(`INVALID ${url}`); errs.forEach(e => console.error('  - ' + e)); process.exitCode = 1; }
      else console.log(`VALID ${url} (${doc.facts.length} ${doc.facts.length===1?'fact':'facts'}, bfp_version ${doc.bfp_version})`);
    } catch (e) { console.error('error: ' + e.message); process.exitCode = 1; }
  } else if (cmd === 'init') {
    const out = target || 'brand-facts.json';
    if (fs.existsSync(out)) { console.error(`error: ${out} already exists`); process.exitCode = 1; }
    else { fs.writeFileSync(out, JSON.stringify(STARTER, null, 2) + '\n'); console.log(`Wrote ${out}. Edit it, then run: bfp validate ${out}`); }
  } else {
    console.log(`Brand Facts Protocol CLI

Usage:
  bfp <domain|brand>           Same as bfp facts
  bfp facts <domain|brand>     Facts for one record from the Brand Facts Registry
        --product              Treat the value as a product name
        --include <list>       domain, ai_visibility, ad_creative (needs a key)
        --json                 Print the API response
  bfp search <term>            Records that match a name or domain
  bfp history <domain|brand>   Versions of a record (needs a key)
  bfp usage                    Brands used this month (needs a key)
  bfp validate <domain|file>   Validate a brand-facts.json (fetches /.well-known/brand-facts.json)
  bfp init [file]              Write a starter brand-facts.json

Key: set BRANDFACTS_KEY. Facts and search work with no key. Free key: https://thebrandfacts.ai/console/
Registry: https://thebrandfacts.ai/docs  |  Spec: https://brandfactsprotocol.ai  |  ${REPO}`);
  }
  await starPrompt();
})();
