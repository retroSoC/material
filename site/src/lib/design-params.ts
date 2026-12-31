export const designKey='compareDesigns';
export const designAnchor='design-compare';
export const designParams=[designKey,'designStage','designRole','designProject','designRun','designRevision'];

// Retain invalid values until the user chooses to reset. Dropping a bad
// parameter during translation would silently broaden the result.
export function retainDesignFilters(target:URLSearchParams,source:URLSearchParams){
  for(const key of designParams)for(const value of source.getAll(key))target.append(key,value);
}
