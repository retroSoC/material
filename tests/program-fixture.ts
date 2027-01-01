import { loadArchive } from '../tools/archive';
import { readPrograms } from '../tools/events/audit';
import { pilotProof } from '../tools/events/pilot';

export const batch = 'fsic-2025-program';
export const editions = readPrograms();
// Public agenda metadata and synthetic copy only. Tests do not read local drafts.
const archive = loadArchive();
const parent = archive.events.find(e=>e.id==='fsic-2025')!;
parent.sources=['fsic-ihp'];
delete parent.details;
const entities = archive.entities.filter(e=>['fsic','leo-moser','mohamed-gaber','greyhound','fabulous'].includes(e.id));
const records = ['fsic-2025','place-fsic-2025','fsic-germany-program',
  ...entities.flatMap(e=>[e.id,...e.sources])];
const details = editions[4].items.filter(item=>item.credit?.includes('Leo Moser')).map(item=>{
  const evidence = {source:'fsic-germany-program',locator:item.id};
  const copy = {zh:'测试', 'zh-tw':'測試', en:'Test', ja:'テスト'};
  const people = item.credit!.includes('Mohamed Gaber') ? ['leo-moser','mohamed-gaber'] : ['leo-moser'];
  return {
    id:item.id, kind:item.kind, originalTitle:item.title, on:item.on, start:item.time, section:item.section,
    title:copy, summary:copy, summaryEvidence:evidence, technical:copy, technicalEvidence:evidence,
    status:'listed', evidence, credits:people.map(actor=>({actor,role:'speaker',
      name:entities.find(e=>e.id===actor)!.name.en,evidence,identityEvidence:evidence})),
    links:item.title.includes('Greyhound') ? [{target:'fabulous',relation:'uses',evidence:{source:'greyhound-fsic',locator:'Abstract'}}] : [],
  };
});
export const pilot = pilotProof(archive,{batch:{name:batch,records:[...new Set(records)]},event:'fsic-2025',sources:[],details});
