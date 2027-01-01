import { z } from 'zod';

export const languages = ['zh', 'zh-tw', 'en', 'ja'] as const;
export type Language = typeof languages[number];
const text = z.string().trim().min(1);
const legacyText = z.strictObject({ zh: text, en: text });
const trilingualText = legacyText.extend({ 'zh-tw': text });
const localized = trilingualText.extend({ ja: text });
const id = z.string().regex(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
const links = z.array(id).min(1);
const date = z.union([
  z.string().regex(/^[1-9]\d{3}$/, 'Expected a year'),
  z.string().regex(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/, 'Expected YYYY-MM'),
  z.iso.date(),
]);

export const layers = ['isa','rtl','verification','tools','pdk','gds'] as const;
export const purposes = ['design','tool','platform','course','conference','model','batch','predictive-pdk','program','study','resource'] as const;
export const topics = ['architecture','processor','eda','pdk','fabrication','education','community'] as const;
export const coverageRoles = ['announcement','retrospective','paper','followup','operator','press','context'] as const;
export const designRoles = ['design','component','demonstration','intent'] as const;
export const designStages = ['planned','listed','submitted','fabricated','returned','tested'] as const;
export const progressStages = ['planned', 'submitted', 'fabricated', 'returned', 'tested', 'shipped', 'cancelled'] as const;

// A citation locates an assertion within a source, not just a conference URL.
const citation = z.strictObject({ source: id, locator: text });
export const detailFields = ['title', 'summary', 'technical', 'limitations'] as const;
export const detailKinds = ['talk', 'lightning', 'keynote', 'panel', 'tutorial', 'workshop',
  'opening', 'discussion', 'closing', 'design', 'entry', 'release', 'lesson', 'publication', 'statistics', 'experiment'] as const;
const eventDetail = z.strictObject({
  id, kind: z.enum(detailKinds), title: localized, originalTitle: text,
  on: date, start: z.iso.time({precision: -1}).optional(), section: text.optional(),
  status: z.enum(['tentative', 'listed', 'confirmed', 'cancelled', 'absent', 'catalogued']),
  partOf: id.optional(),
  counts: z.array(z.strictObject({
    unit: z.enum(['submissions','teams','seats']), value: z.int().nonnegative(), evidence: citation,
  })).min(1).optional(),
  relatedEvents: z.array(z.strictObject({event:id, evidence:citation})).min(1).optional(),
  evidence: citation,
  // Agenda evidence alone is sufficient for a searchable record.
  summary: localized.optional(), summaryEvidence: citation.optional(),
  technical: localized.optional(), technicalEvidence: citation.optional(),
  limitations: localized.optional(),
  credits: z.array(z.strictObject({
    name: text, affiliation: text.optional(), role: z.enum(['speaker','moderator','author','designer','teacher','organizer']),
    actor: id.optional(), evidence: citation, identityEvidence: citation.optional(),
  })).optional(),
  links: z.array(z.strictObject({
    target: id, relation: z.enum(['about','uses','implements','hosted-by','affiliated-with','mentions','integrates','supports']),
    subject: id.optional(),
    evidence: citation,
  })).optional(),
  resources: z.array(z.strictObject({
    kind: z.enum(['slides','video','paper','code','documentation']), url: z.url({protocol:/^https$/}),
    evidence: citation, checkedOn: z.iso.date().optional(),
    availability: z.enum(['reachable','unavailable','unknown']).optional(),
    recording: z.strictObject({url:z.url({protocol:/^https$/,hostname:/^peertube\.f-si\.org$/}),
      durationSeconds:z.int().positive(), title:text}).optional(),
  })).optional(),
});
export type EventDetail = z.infer<typeof eventDetail>;

// The legacy validator is reserved for replaying immutable bilingual snapshots.
function archiveWith<T extends typeof legacyText | typeof trilingualText | typeof localized>(localized: T) {
  const source = z.strictObject({
    id,
    name: localized,
    author: text,
    authorUrl: z.url({ protocol: /^https$/ }).optional(),
    url: z.url({ protocol: /^https$/ }),
    grade: z.enum(['S', 'A', 'B', 'C']),
    verification: z.enum(['checked', 'pending']),
    published: date.optional(),
    // Origin in the fixed source snapshot, separate from the external citation.
    lines: z.array(z.string().regex(/^[1-9]\d*(?:-[1-9]\d*)?$/)).min(1).optional(),
    consulted: z.iso.date().optional(),
  });

  const disclosure = z.strictObject({
    version: text,
    repository: z.strictObject({
      name:text, revision:z.string().regex(/^[0-9a-f]{40}$/), source:id,
      license:text.optional(), licenseSource:id.optional(),
    }).optional(),
    maintainers: z.strictObject({names:z.array(text).min(1),source:id}).optional(),
    layers: z.array(z.strictObject({
      layer: z.enum(layers),
      access: z.enum(['open','partial','restricted','closed']),
      source: id,
    })),
    silicon: z.strictObject({
      stage: z.enum(['proposed','submitted','fabricated','returned','validated']),
      source: id,
    }).optional(),
  });

  const entity = z.strictObject({
    id, name: localized, intro: localized, aliases: z.array(text),
    kind: z.enum(['project', 'organization', 'person', 'technology']),
    disclosure: disclosure.optional(),
    projectReview: z.strictObject({
      purpose:z.enum(purposes), source:id, scope:localized, locator:localized,
      // Sources for the batch check in locator, including unresolved cases.
      // A citation here does not establish a design's inclusion in a shuttle.
      runSources:links.optional(),
      // Process profiles require the kit registry, never just a tag.
      functions:z.array(z.strictObject({
        role:z.enum(['eda','ip','soc','shuttle','analog','hdl','ai']), source:id,
      })),
      notApplicable:z.array(z.enum(layers)).optional(),
    }).optional(),
    silicon: z.strictObject({
      processNm: z.number().positive(),
      frequencyGHz: z.number().positive(),
      source: id,
    }).optional(),
    sources: links,
  });

  // Directed edge from the primary entity to a named participant, at this event's date.
  const technologyLink = z.strictObject({
    target: id, relation: z.enum(['uses-tool', 'uses-pdk', 'implements-isa']),
    version: text, source: id,
  });
  const event = z.strictObject({
    id, title: localized, summary: localized,
    kind: z.enum(['opening', 'deadline', 'tapeout', 'return', 'plan', 'launch', 'release', 'results']),
    topics: z.array(z.enum(topics)).min(1).optional(),
    milestone: z.boolean().optional(),
    related: links.optional(),
    // One instance may have evidence in several events. Neither the event date
    // nor the run's aggregate status is a date or result for the whole design.
    designLinks: z.array(z.strictObject({
      id, project:id, run:id, role:z.enum(designRoles), stage:z.enum(designStages),
      entry:z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/).optional(),
      revision:z.string().regex(/^[0-9a-f]{40}$/).optional(),
      name:localized, note:localized, sources:links,
    })).min(1).optional(),
    technologyLinks: z.array(technologyLink).min(1).optional(),
    contributions: z.array(z.strictObject({
      actor:id, role:localized, source:id,
    })).min(1).optional(),
    details: z.array(eventDetail).min(1).optional(),
    programStart: date.optional(),
    programContext: z.array(z.strictObject({event:id, evidence:citation})).min(1).optional(),
    on: date, end: date.optional(),
    entity: id, shuttle: id.optional(), sources: links,
    // A legacy location is one documented place. Never project a multi-place
    // event or a future venue onto that field. Each place owns its role and sources.
    location: id.optional(),
    placeLinks: z.array(z.strictObject({
      place: id, source: id, status: z.enum(['documented','planned']),
      on: date.optional(), end: date.optional(),
    })).min(1).optional(),
    placeReview: z.strictObject({
      status: z.enum(['located','online','hybrid','planned','insufficient','conflict']),
      note: localized, source: id,
    }).optional(),
    openingType: z.enum(['event','registration','submission']).optional(),
  });

  const news = z.strictObject({
    id, title: localized, summary: localized,
    source: id, events: links,
    // Each observation inherits this report's sole source. A multi-event
    // report may have a different evidentiary role for each linked event.
    coverage: z.array(z.strictObject({
      event: id, role: z.enum(coverageRoles), claim: localized, limit: localized,
    })).min(1).optional(),
  });

  // The source attests a stage by asOf. This need not be the date of fabrication.
  const progress = z.strictObject({
    stage: z.enum(progressStages), asOf: date, source: id, note: localized,
    sample: text.optional(),
  });
  const tapeout = z.strictObject({
    id, name: text, parent: id.optional(),
    status: z.enum(['host', 'submitted', 'cancelled','open']),
    call: z.strictObject({ opens: z.iso.date(), deadline: z.iso.date(), asOf: z.iso.date(), source: id }).optional(),
    process: text.optional(), processSource: id.optional(),
    progress: z.array(progress).min(1).optional(), sources: links,
  });

  const metric = z.strictObject({
    id, shuttle: id, measure: z.literal('submitted-projects'),
    value: z.int().nonnegative(), sources: links,
  });

  const geography = z.strictObject({
    id, name: localized, region: id.optional(),
    role: z.enum(['venue', 'institution', 'author', 'foundry']),
    sources: links,
  });

  return z.strictObject({
    sources: z.array(source),
    entities: z.array(entity),
    events: z.array(event),
    news: z.array(news),
    tapeouts: z.array(tapeout),
    metrics: z.array(metric),
    geography: z.array(geography),
  });
}

export const legacyArchiveSchema = archiveWith(legacyText);
export const trilingualArchiveSchema = archiveWith(trilingualText);
export const archiveSchema = archiveWith(localized);
export type Archive = z.infer<typeof archiveSchema>;
export type Project = Archive['entities'][number];
export type Milestone = Archive['events'][number];
export type DesignLink = NonNullable<Milestone['designLinks']>[number];
export type Report = Archive['news'][number];
export type Source = Archive['sources'][number];

export function schemaText() {
  return JSON.stringify(z.toJSONSchema(archiveSchema, {
    target: 'draft-2020-12', reused: 'ref', io: 'input',
  }), null, 2) + '\n';
}
