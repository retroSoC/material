// Editorial isometric diagrams, not physical die layouts. The coordinate system
// is centered on the die so all four edges can share the same bonding pattern.
const inks = {
  'tiny-tapeout': ['#043e36', '#007961', '#4fcfac', '#bdf6dc', 'TT01', 'SKY130'],
  xiangshan: ['#172e59', '#375ba1', '#76b7f6', '#d2eaff', 'YQH', 'RISC-V'],
  retrosoc: ['#522319', '#9b4823', '#f4934a', '#ffe1af', 'TT10', 'retroSoC'],
};

function repeat(count: number, fn: (i: number) => string) {
  return Array.from({length: count}, (_,i) => fn(i)).join('');
}

function slab(half: number, y: number, depth: number, edge: string, face: string, contents = '') {
  const x = half * .92;
  return `<g transform="translate(320 ${y})">
    <path fill="${edge}" d="M${-2*x} 0v${depth}L0 ${x+depth}l${2*x} ${-x}v${-depth}Z"/>
    <path fill="#001616" opacity=".34" d="M0 ${x}v${depth}l${2*x} ${-x}v${-depth}Z"/>
    <path fill="none" stroke="#fff" opacity=".35" d="M0 ${x}v${depth}"/>
    <g transform="matrix(.92 .46 -.92 .46 0 0)">
      <rect x="${-half}" y="${-half}" width="${half*2}" height="${half*2}" fill="${face}" stroke="#ceeee1" stroke-width="1.2"/>
      ${contents}
    </g>
  </g>`;
}

function lattice() {
  // The cover arranges 152 symbolic tiles in a 13 × 12 field.
  return repeat(12, row => repeat(13, col => {
    if ((row === 0 || row === 11) && (col === 0 || col === 12)) return '';
    return `<use href="#cell${(row*row+col*3+row*col)%5}" x="${col*15-97}" y="${row*16-95}"/>`;
  }));
}

function logic(id: string) {
  if (id === 'tiny-tapeout') return lattice();
  const cpu = id === 'xiangshan';
  const blocks = cpu ?
    [[-96,-96,73,70],[-20,-96,68,70],[51,-96,45,192],[-96,-23,144,53],[-96,33,70,63],[-23,33,71,63]] :
    [[-96,-96,192,37],[-96,-56,37,152],[-56,-56,112,112],[59,-56,37,152],[-56,59,112,37]];
  return blocks.map(([x,y,w,h],i) => `<g transform="translate(${x} ${y})">
    <rect width="${w}" height="${h}" fill="${i%2?'url(#wires)':'url(#memory)'}" stroke="#fbda96"/>
    <rect x="4" y="4" width="${w-8}" height="${h-8}" fill="none" stroke="#fff" opacity=".6"/>
  </g>`).join('');
}

export function drawChip(id: string) {
  const [dark,mid,light,pale,model,technology] = inks[id as keyof typeof inks] ?? inks['tiny-tapeout'];
  const edges = (s: string) => repeat(4, i => `<g transform="rotate(${90*i})">${s}</g>`);
  const pads = repeat(24, i => `<use href="#pad" x="${i*10-115}"/>`);
  const traces = repeat(10, i => {
    const x = 8 + i*9;
    const y = 15 + i%3*8;
    return `<path d="M${x} 126v${y}l${18+i%4*6} 21v55M${-x} 126v${y}l-25 25v55"/>`;
  });
  const guides = repeat(4, i => `<path d="M${[53,587,53,587][i]} ${i<2?60:370}h12m-6-6v12"/>`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="422" viewBox="0 0 640 422">
  <defs>
    <linearGradient id="metal" x2="1" y2=".5"><stop stop-color="${pale}"/><stop offset=".45" stop-color="${light}"/><stop offset="1" stop-color="${mid}"/></linearGradient>
    <linearGradient id="die" x1="0" y1="0" x2=".9" y2="1"><stop stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
    <linearGradient id="gold"><stop stop-color="#ca8525"/><stop offset=".5" stop-color="#ffecab"/><stop offset="1" stop-color="#eba64a"/></linearGradient>
    <filter id="shadow" x="-50%" y="-60%" width="210%" height="230%"><feGaussianBlur stdDeviation="14"/></filter>
    <pattern id="wires" width="8" height="16" patternUnits="userSpaceOnUse"><rect width="8" height="16" fill="${dark}"/><path d="M2 0v16M4 0v6l2 2v8" stroke="${light}" stroke-width="1.1"/><path d="M0 0v16" stroke="#fed389"/></pattern>
    <pattern id="memory" width="15" height="14" patternUnits="userSpaceOnUse"><rect width="14" height="13" fill="${mid}"/><path d="M1 2h10m-9 3h10M2 8h9m-10 3h10" stroke="${pale}" stroke-width="1.3"/></pattern>
    <g id="pad"><rect x="-3" y="110" width="6" height="10" fill="url(#gold)" rx=".7"/><path d="M0 111v-8l-2-3" stroke="#ffe4a5" stroke-width="1.3"/></g>
    ${repeat(5, i => `<g id="cell${i}"><rect width="14" height="15" fill="${[light,mid,pale,dark,mid][i]}"/>
      <path fill="none" stroke="${i%2?pale:dark}" stroke-width=".95" d="M2 2h9v4H6v6H2V8h2M9 9h3v4H9Z"/>
      <path stroke="${i%2?light:mid}" d="M3 4h6m-6 1.5h2"/>
      ${i===3?'<rect x="2" y="2" width="5" height="5" fill="#ffc86b"/>':''}
    </g>`)}
  </defs>
  <g stroke="${mid}" stroke-width="1" opacity=".4">${guides}</g>
  <g fill="none" stroke="${mid}" opacity=".23" transform="matrix(.92 .46 -.92 .46 320 226)">${edges(traces)}</g>
  <path d="M42 256 320 111 597 256 320 399Z" filter="url(#shadow)" fill="${dark}" opacity=".27"/>
  ${slab(146,234,14,dark,'url(#die)', edges(repeat(24, i=>`<rect x="${i*11-130}" y="135" width="7" height="9" fill="url(#gold)"/>`)))}
  ${slab(133,218,9,mid,'url(#metal)',edges(pads))}
  ${slab(126,208,6,dark,'url(#die)')}
  <g stroke="${mid}" stroke-dasharray="3 3" opacity=".6"><path d="M88 161v47m464-47v47M320 277v47"/></g>
  ${slab(126,159,11,dark,'url(#die)', `
    <rect x="-123" y="-123" width="246" height="246" fill="none" stroke="${light}" stroke-width="2"/>
    ${edges(pads)}
    <rect x="-103" y="-103" width="206" height="206" fill="${dark}" stroke="${pale}" stroke-width="1.5"/>
    <rect x="-99" y="-99" width="198" height="198" fill="none" stroke="${light}"/>
    ${logic(id)}
    <path d="M-123-123H123L-123 16Z" fill="#fff" opacity=".09"/>
    <circle cx="-115" cy="-115" r="3.5" fill="#fff3c8"/>`)}
  <g fill="none" stroke="${dark}" stroke-width="1.15">
    <path d="M439 120 507 52h63M199 289l-54 54H80"/>
    <g fill="#ffcf6b"><circle cx="439" cy="120" r="4"/><circle cx="199" cy="289" r="4"/></g>
  </g>
  <g font-size="13" font-family="monospace" font-weight="bold" letter-spacing="1" fill="${dark}">
    <text x="569" y="43" text-anchor="end">${model}</text>
    <text x="80" y="334">${technology}</text>
  </g>
</svg>`;
}
