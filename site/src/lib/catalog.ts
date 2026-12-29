import {designIndex} from './designs';
import { subjectIndex } from './subjects';
import { profilesFor } from './profiles';
import { approvedIssues } from './insights';
import { evidenceIndex } from './evidence';
import { publicRevision } from './edition';
import { loadArchive } from '../../../tools/archive';
import type { Milestone, Report } from '../../../schemas/archive';

// Vite tracks each source file, including edits while the local preview runs.
const yamlFiles = import.meta.glob<string>('/data/*.yaml', { eager: true, query: '?raw', import: 'default' });
export const archive = loadArchive((file) => yamlFiles['/' + file]);
export const designs = designIndex(archive);
export const profiles = profilesFor(archive, yamlFiles['/data/profiles.yaml'] ?? null);
export const insights = approvedIssues(archive, yamlFiles['/data/insights.yaml'] ?? '[]');
export const evidence = evidenceIndex(archive, publicRevision);
export const subjects=subjectIndex(archive,evidence);
export const shuttles = [...evidence.runs.values()];
export const events = [...archive.events].sort((a, b) => b.on.localeCompare(a.on));
export const source = (id: string) => archive.sources.find((s) => s.id === id)!;
export const project = (id: string) => archive.entities.find((p) => p.id === id)!;
export const reports = [...archive.news].sort((a, b) =>
  (source(b.source).published ?? '').localeCompare(source(a.source).published ?? ''),
);

export const participants = (item: Milestone) => [item.entity, ...(item.related ?? [])];
export const forEntity = (id: string) => events.filter((item) => participants(item).includes(id));
export const featured = archive.entities.filter((item) =>
  ['tiny-tapeout', 'xiangshan', 'retrosoc'].includes(item.id),
);
export const relatedReports = (items: Milestone[]) =>
  reports.filter((item) => items.some((event) => item.events.includes(event.id)));
export const relatedEvents = (item: Report) => events.filter((event) => item.events.includes(event.id));

export function runDetails(items: Milestone[]) {
  const runs = archive.tapeouts.filter((run) => items.some((e) => e.shuttle === run.id));
  return runs.map((run) => ({
    ...run,
    host: archive.tapeouts.find((parent) => parent.id === run.parent),
    count: archive.metrics.find((m) => m.shuttle === run.id && m.measure === 'submitted-projects')?.value,
  }));
}
