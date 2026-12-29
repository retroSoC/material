import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { StdioServerTransport } from '@modelcontextprotocol/server/stdio';
import { library } from './library';
import { createTools } from './tools';

const [name, json, ...text] = process.argv.slice(2);
const load = (file: string) => JSON.parse(readFileSync(file, 'utf8'));
const root = '.cache/editorial/public';
const api = process.env.MATERIAL_API;
const pin = api ? {
  revision: Number(process.env.MATERIAL_REVISION), sha256: process.env.MATERIAL_SHA256 ?? '',
} : {
  revision: load(join(root, 'manifest.json')).revision,
  sha256: load('.cache/release/files.json')['api/v1/editions.json'],
};
const service = createTools(library(api ?? join(root, 'api/v1'), pin));
if (name === 'mcp') await service.server.connect(new StdioServerTransport());
else console.log(JSON.stringify(service.call(name, json === 'zh' || json === 'zh-tw' || json === 'en' || json === 'ja' ?
  { lang: json, [name === 'ask' ? 'question' : name === 'search' ? 'query' : 'id']: text.join(' ') } :
  JSON.parse(json === '-' ? readFileSync(0, 'utf8') : json ?? '{}')), null, 2));
