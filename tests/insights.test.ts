import { expect, test } from 'vitest';
import { interfaceRevision, read } from '../tools/editorial/batch';
import { history, replay } from '../tools/editorial/history';
import { approvedIssues, parseIssues, stats } from '../site/src/lib/insights';
import { bounds, classify } from '../tools/intake/digest';

const log = history('.');
const data = replay(log.slice(0, 68)).data;
// The v92 reviews change event evidence for the week and the year.
const current=read('data/insights.yaml');
const v94=parseIssues(current).filter(i=>!i.selection);
// The bilingual evidence pin predates the additional Taiwan translation.
v94.find(i=>i.period==='year')!.pin='73364c288db15686001ce77fd64a6f4496b0c172d69ece72fe00c9c4d768b1b1';
v94.find(i=>i.period==='month')!.pin='87c338d9ca67523665840215b84e01a088f9317bcf565281b4f7fcc71b69150f';
v94.find(i=>i.period==='week')!.pin='f32511ca75f4b273f0198c21553d77f48f09168eab7c0cf11f2c9c7583615d80';
const geoText=JSON.stringify(v94);
const oldIssues=parseIssues(geoText);
oldIssues.find(i=>i.period==='month')!.pin='61c87057820244fbea027c74e08ecb273c0e428dfb81b07d3af3c651b89ec8d0';
oldIssues.find(i=>i.period==='week')!.pin='6c94cc67090b724ab2cca9c3d98248e2514f9de511c7a2febfaa159e3cf93296';
const now=JSON.stringify(oldIssues);
const v80 = parseIssues(now);
v80.find(i=>i.period==='week')!.pin='c4a5bffa4d48d13da169ee7d7b6dbea8cd58709e492c87462c81904f85875d5d';
v80.find(i=>i.period==='year')!.pin='15f971ba9e58cd01a1b3c2f8d242d846b0f1efafb171b5e92b0edcab89bb2ae8';
const currentText=JSON.stringify(v80);
// v80 adds the Nanjing affiliation to agent-ppa. Keep the published v68
// fingerprint with the v68 snapshot, never recompute it from the test input.
const legacy = parseIssues(currentText);
legacy.find(issue=>issue.id==='verification-week')!.pin =
  '9c0e5764553017e56c2c1c66cf6b9359c723f1ada957621dfa94e297b576aa76';
const text = JSON.stringify(legacy);

test('the weekly insight requires the matching evidence on both sides of the v80 change',()=>{
  const current = replay(log.slice(0, 80)).data;
  for (const [snapshot,mismatched] of [[data,currentText],[current,text]] as const)
    expect(approvedIssues(snapshot,mismatched).map(i=>i.period)).toEqual(['month','year']);
  const issues=approvedIssues(current,currentText);
  expect(issues.map(i=>i.period)).toEqual(['month','week','year']);
  expect(stats(current,issues[0])).toMatchObject({events:11,news:4});
  expect(stats(current,issues[1])).toMatchObject({events:20,news:8});
  expect(stats(current,issues[2])).toMatchObject({events:87,news:34});
});

test('all three editorial windows use digest precision and count background separately', () => {
  const issues = approvedIssues(data, text);
  expect(issues.map((i) => i.period)).toEqual(['month', 'week', 'year']);
  for (const issue of issues) {
    const totals = stats(data, issue);
    const dates = bounds(issue.period, issue.until);
    expect(totals.events).toBe(data.events.filter((e) => classify(e.on, dates) === 'in').length);
    expect(totals.news).toBe(
      data.news.filter(
        (n) => classify(data.sources.find((s) => s.id === n.source)?.published, dates) === 'in',
      ).length,
    );
  }
  expect(stats(data, issues[0])).toMatchObject({ events: 10, news: 4, undated: 2, uncertain: 2 });
  expect(stats(data, issues[1])).toMatchObject({ events: 20, news: 8 });
  expect(stats(data, issues[2])).toMatchObject({ events: 85, news: 34 });
});

test('removing or correcting referenced evidence hides that edition of the article only', () => {
  const copy = structuredClone(data);
  const missing = copy.sources.find((s) => s.id === 'ecos-results')!;
  missing.url = 'https://example.org/correction';
  expect(approvedIssues(copy, text).map((i) => i.period)).toEqual(['week', 'year']);
  copy.sources = copy.sources.filter((s) => s.id !== missing.id);
  expect(approvedIssues(copy, text)).toHaveLength(2);
  copy.events = copy.events.filter((e) => e.id !== 'yosys-072-release');
  expect(approvedIssues(copy, text).map((i) => i.period)).toEqual(['year']);
  const invalid = parseIssues(text);
  expect(interfaceRevision('.', text)).not.toBe(interfaceRevision('.', text.replace('从开放 PDK', '从 PDK')));
  const wrongDate = structuredClone(invalid);
  wrongDate[0].until = '2026-09-01';
  expect(approvedIssues(data, JSON.stringify(wrongDate))).toHaveLength(2);
  invalid[0].title.en = '';
  expect(() => parseIssues(JSON.stringify(invalid))).toThrow();
  expect(() => parseIssues(JSON.stringify([invalid[1], invalid[1]]))).toThrow();
});

test('the pilot rebases exactly two reviewed features without changing their copy',async()=>{
  const draft=replay(log.slice(0,92)).data;
  expect(approvedIssues(draft,now).map(i=>i.period)).toEqual(['month','week','year']);
  expect(approvedIssues(draft,currentText).map(i=>i.period)).toEqual(['month']);
  expect(approvedIssues(replay(log.slice(0,91)).data,now).map(i=>i.period)).toEqual(['month']);
},30000);

test('the full location review refreshes the monthly and weekly pins only',async()=>{
  const reviewed=replay(log.slice(0,94)).data;
  expect(approvedIssues(reviewed,geoText).map(i=>i.period)).toEqual(['month','week','year']);
  expect(approvedIssues(reviewed,now).map(i=>i.period)).toEqual(['year']);
  expect(approvedIssues(replay(log.slice(0,93)).data,geoText).map(i=>i.period)).toEqual(['year']);
},30000);

test('the original three features and the new publication selections remain available',async()=>{
  const {loadArchive}=await import('../tools/archive');
  const all=approvedIssues(loadArchive(),current);
  expect(all.filter(i=>!i.selection).map(i=>i.id)).toEqual(['from-pdk-to-silicon','verification-week','learning-in-2025']);
  expect(all.filter(i=>i.selection)).toHaveLength(3);
});
