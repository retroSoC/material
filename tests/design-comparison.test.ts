import {expect,it} from 'vitest';
import {loadArchive} from '../tools/archive';
import {isReviewedProject,projectRows} from '../site/src/lib/project-index';
import {retainDesignFilters} from '../site/src/lib/design-params';

it('excludes unreviewed projects from the comparison picker and table',()=>{
  const data=loadArchive();
  const tiny=data.entities.find(e=>e.id==='tinyqv')!;
  expect(isReviewedProject(tiny)).toBe(true);
  const unreviewed={...tiny,projectReview:undefined};
  expect(isReviewedProject(unreviewed)).toBe(false);
  expect(projectRows({...data,entities:[unreviewed]})).toEqual([]);
});

it('retains design query keys and preserves invalid duplicates for recovery',()=>{
  const params=new URLSearchParams();
  retainDesignFilters(params,new URLSearchParams('designRole=design&designRole=&designStage=listed&unrelated=yes'));
  expect(params.toString()).toBe('designStage=listed&designRole=design&designRole=');
});
