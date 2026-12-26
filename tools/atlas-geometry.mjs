// Run with Node from the repository root, passing the unmodified Natural Earth GeoJSON.
// Input, terms and projection are documented in docs/atlas.md.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const input = readFileSync(process.argv[2]);
if (createHash('sha256').update(input).digest('hex') !==
    '6866c877d39cba9c357620878839b336d569f8c662d3cfab4cb1dbe2d39c977f') {
  throw new Error('Expected Natural Earth v5.1.2 ne_110m_admin_0_countries.geojson');
}
const project = ([lon, lat]) => [Math.round((lon+180)*10)/10, Math.round((90-lat)*10)/10];
const shapes = {};
for (const { geometry, properties: p } of JSON.parse(input).features) {
  if (p.ADM0_A3 === 'ATA') continue;
  const code = (p.ISO_A2_EH === '-99' ? p.ADM0_A3 : p.ISO_A2_EH).toLowerCase();
  if (shapes[code]) throw new Error('Duplicate region: '+code);
  const rings = geometry.type === 'Polygon' ? geometry.coordinates : geometry.coordinates.flat();
  const path = rings.map(ring=>'M'+ring.slice(0,-1).map(project).join(' ')+'Z').join('');
  shapes[code] = { path, point: project([p.LABEL_X,p.LABEL_Y]), europe: p.CONTINENT === 'Europe' };
}
writeFileSync('site/src/lib/atlas-geometry.json', JSON.stringify(shapes,null,2)+'\n');
