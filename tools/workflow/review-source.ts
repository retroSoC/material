import { createHash } from 'node:crypto';
import { fullSha, positive, requireState } from './authority.ts';

export function fingerprint(value: unknown) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

type TreeEntry = { path: string; sha: string; type: string; mode: string };
type Tree = { sha: string; truncated: boolean; tree: TreeEntry[] };
export type Changed = { filename: string; previous_filename?: string; status: string };
export type TreeDiff = { path: string; before: string | null; after: string | null };
export type Source = {
  tree(root: string): Tree;
  page(page: number, perPage: 100): Changed[];
  blob(sha: string): Uint8Array;
  // This decision belongs to trusted policy outside the candidate checkout.
  approvedForReview(change: TreeDiff): boolean;
  attest(kind: 'generated' | 'receipt' | 'font', change: TreeDiff): string | undefined;
};
export type Segment = { path: string; part: number; total: number; change: string };
export type Coverage = TreeDiff & {
  kind: 'source' | 'translation' | 'generated' | 'receipt' | 'font';
  proof?: string;
  segments: Segment[];
};

function tree(src: Source, root: string) {
  const t = src.tree(root);
  requireState(fullSha(root) && t.sha === root && t.truncated === false && Array.isArray(t.tree), 'Incomplete tree');
  const rows = t.tree.filter(e => e.type !== 'tree');
  const byPath = new Map(rows.map(row => [row.path,row]));
  requireState(byPath.size === rows.length,'Duplicate tree item');
  return byPath;
}

// Derive the complete set from the tested merge and its base. REST patches may
// be absent or truncated and a rename needs evidence for both names.
export function changes(src: Source, baseTree: string, mergeTree: string, count: number) {
  requireState(positive(count),'Missing file count');
  const before=tree(src,baseTree), after=tree(src,mergeTree);
  const all: TreeDiff[]=[];
  for(const path of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    const a=before.get(path), b=after.get(path);
    if (a && b && a.sha===b.sha && a.mode===b.mode && a.type===b.type) continue;
    requireState(path.length>0 && path.length<=1024 && !/[\\\p{Cc}\p{Cf}]/u.test(path) &&
      !path.split('/').some(p=>!p||p==='.'||p==='..') &&
      [a,b].every(e=>!e || (e.type==='blob' && e.mode==='100644' && fullSha(e.sha))),
      'Unsupported path, symlink, submodule or mode');
    all.push({path,before:a?.sha??null,after:b?.sha??null});
  }
  // A tree diff can contain up to two paths for every reported file.
  requireState(all.length>=count && all.length<=2*count,'Inconsistent merge tree');
  const listed = new Set<string>();
  for(let start=0;start<Math.min(count,3000);start+=100){
    const page=src.page(1+start/100,100);
    requireState(page.length===Math.min(100,count-start),'Partial file list');
    for(const item of page){
      const paths=item.status==='renamed'?[item.previous_filename,item.filename]:[item.filename];
      for(const p of paths){
        requireState(p && !listed.has(p),'Missing rename or duplicate file');
        listed.add(p);
      }
    }
  }
  for(const row of all)requireState(listed.delete(row.path)||count>3000,'Unlisted file');
  requireState(listed.size===0,'File list does not match tested tree');
  return all;
}

const privatePath=/(^|\/)(?:\.env|\.cache|\.intake|\.aws|\.ssh|data\/library|private|confidential|credentials?|secrets?|.*\.(?:key|pem|p12|pfx|kdbx))($|\/|\.)/i;
const sensitive=/-----BEGIN [A-Z ]*PRIVATE KEY-----|\b(?:github_pat_|gh[pousr]_|sk-|AKIA)[\w-]{12,}|(?:password|api[_-]?key|token|secret)\s*[:=]\s*['"]?[\w\-/+.]{9,}/i;
export function inspectText(text: string) {
  requireState(!sensitive.test(text) && !text.includes('\0'), 'Sensitive or binary review material');
}

function content(src: Source, sha: string|null) {
  if(!sha)return '';
  const bytes=src.blob(sha);
  const oid=createHash('sha1').update('blob '+bytes.byteLength+'\0').update(bytes).digest('hex');
  requireState(oid===sha,'Changed or truncated blob');
  const text = new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);
  inspectText(text);
  return text;
}

function kindOf(path: string): Coverage['kind'] {
  if(/^editorial\/(?:history|reviews)\/.+\.json$/.test(path))return 'receipt';
  if(path==='schemas/archive.schema.json'||path==='tools/workflow/action-inventory.json')return 'generated';
  if(/\.(?:woff2?|[ot]tf)$/.test(path))return 'font';
  if(/^(content\/wiki\/|data\/.*\.yaml$|editorial\/glossary.yaml$)/.test(path))return 'translation';
  return 'source';
}

function segment(path:string, before:string, after:string): Segment[] {
  const a=before.split('\n'), b=after.split('\n');
  let start=0,end=0;
  while(start<Math.min(a.length,b.length)&&a[start]===b[start])start++;
  while(end<Math.min(a.length,b.length)-start&&a[a.length-end-1]===b[b.length-end-1])end++;
  const from=Math.max(0,start-2);
  const lines=['@@ from line '+(from+1)+' @@',
    ...a.slice(from,a.length-Math.max(end-2,0)).map(s=>'-'+s),
    ...b.slice(from,b.length-Math.max(end-2,0)).map(s=>'+'+s)].join('\n');
  // Split by Unicode scalar, preserving every changed line, even minified single-line files.
  const parts=lines.match(/[\s\S]{1,6000}/gu)!;
  return parts.map((change,i)=>({path,part:i+1,total:parts.length,change}));
}

export function coverage(src: Source, rows: TreeDiff[]): Coverage[] {
  return rows.map(row=>{
    requireState(!privatePath.test(row.path),'Private path blocked');
    inspectText(row.path);
    const kind=kindOf(row.path);
    if(kind==='generated'||kind==='receipt'||kind==='font'){
      const proof=src.attest(kind,row);
      requireState(proof&&/^[a-f0-9]{64}$/.test(proof),'Missing independent file verification');
      return {...row,kind,proof,segments:[]};
    }
    requireState(src.approvedForReview(row)===true,'Unapproved disclosure');
    return {...row,kind,segments:segment(row.path,content(src,row.before),content(src,row.after))};
  });
}

// Unknown or policy-sensitive changes require the additional protected environment.
export function needsMaintainer(rows: Coverage[]) {
  return rows.some(row=>!(/^(?:content\/wiki\/[a-z0-9-]+\/(?:zh|zh-tw|en|ja)\.md|data\/[a-z0-9-]+\.yaml|site\/src\/(?:components|styles)\/.+\.(?:astro|css|tsx)|docs\/[a-z0-9-]+\.md|tests\/(?:e2e\/)?[a-z0-9-]+\.(?:spec|test)\.ts|editorial\/(?:reviews|history)\/.+\.json|editorial\/glossary\.yaml)$/.test(row.path)) ||
    /(?:security|delivery|release|automation|auth(?:ority)?|workflows?|permissions?|governance|merge-gate|pages)/i.test(row.path));
}
