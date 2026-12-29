import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {it,expect} from 'vitest';
import {LocalBudget} from '../../tools/workflow/review-budget';
import {now,rates,usage} from './fixture';

it('shares atomic holds across independent connections, commits and retries',()=>{
  const root=mkdtempSync(join(tmpdir(),'material-review-'));
  const file=join(root,'ledger.db'),a=new LocalBudget(file),b=new LocalBudget(file);
  try{
    const hold=a.reserve(5,'call',1_796_000,1000,rates,now);
    expect(hold.reserved).toBe(1_800_000_000);
    expect(b.reconciled(5)).toBe(false);
    expect(()=>b.reserve(5,'new-commit',296000,1000,rates,now)).toThrow(/budget/);
    expect(()=>b.reserve(5,'call',1,1,rates,now)).toThrow();
    expect(b.settle('call',usage)).toBe(162000);
    expect(a.reconciled(5)).toBe(true);
    expect(()=>a.settle('call',usage)).toThrow();
    expect(a.reserve(5,'next',296000,1000,rates,now).reserved).toBe(300000000);
  }finally{
    a.close();b.close();rmSync(root,{recursive:true,force:true});
  }
});

it('enforces a UTC month and lifetime PR cap, retaining unknown usage across rollover',()=>{
  const ledger=new LocalBudget(':memory:');
  const month=Date.parse('2027-01-01T00:00:00Z');
  const amount={...usage,input_tokens:1996000,output_tokens:1000,input_tokens_details:{cached_tokens:0}};
  for(let pr=1;pr<=15;pr++){
    ledger.reserve(pr,'r'+pr,1996000,1000,rates,now);
    if(pr!==15)ledger.settle('r'+pr,amount);
  }
  expect(()=>ledger.reserve(16,'overflow',1,1,rates,now)).toThrow(/budget/);
  expect(()=>ledger.reserve(1,'retry',1,1,rates,month)).toThrow(/budget/);
  expect(ledger.reserve(16,'new-month',1,1,rates,month).month).toBe('2027-01');
  expect(ledger.reconciled(15)).toBe(false);
  expect(()=>ledger.settle('r15',{...usage,output_tokens:1001})).toThrow();
  expect(ledger.reconciled(15)).toBe(false);
  for(const patch of [{input:0},{output:-1},{cached:1001},{validUntil:now},{input:Infinity}]){
    expect(()=>ledger.reserve(17,'bad',1,1,{...rates,...patch},now)).toThrow();
  }
  ledger.close();
})
