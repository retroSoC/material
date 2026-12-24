import { readDate } from './dates';
import type { Catalog } from './consolidate';

// Keep the original qualified observation beside the machine-readable value.
// The subject, not the number of articles or countries, defines the unit.
type Qualifier = 'about' | 'at-least' | 'over' | 'nearly' | 'maximum';
type Measure = [field: string, value: number, unit: string, qualifier?: Qualifier];
const claims: Record<number, Measure[]> = {
  109: [
    ['slots', 40, 'slots'],
    ['outside-ic', 60, '%', 'about'],
  ],
  110: [['cumulative', 100, 'tapeouts', 'nearly']],
  111: [
    ['mpw3', 41, 'tapeouts'],
    ['openroad-cumulative', 140, 'tapeouts', 'over'],
  ],
  112: [
    ['skywater', 6, 'runs'],
    ['unique', 350, 'designs', 'at-least'],
    ['fabricated', 240, 'designs', 'about'],
  ],
  113: [
    ['standard-cells', 15000, 'cells'],
    ['wire-length', 772, 'mm'],
    ['discord', 206, 'people'],
    ['mailing-list', 380, 'people'],
  ],
  114: [
    ['sky130', 8, 'runs'],
    ['gf180-pilot', 1, 'runs'],
    ['submitted', 600, 'submissions', 'at-least'],
    ['countries', 19, 'countries'],
    ['fabricated', 360, 'designs'],
  ],
  115: [
    ['countries', 21, 'countries'],
    ['capacity', 95, '%'],
  ],
  116: [['round-one', 49, 'slots']],
  117: [
    ['participants', 41, 'people'],
    ['countries', 8, 'countries'],
  ],
  118: [
    ['sessions', 9, 'sessions'],
    ['participants', 400, 'people', 'about'],
  ],
  119: [
    ['declared-osoc', 26, 'cores'],
    ['digital', 4, 'chips'],
    ['analog', 2, 'chips'],
  ],
  120: [['registrations', 60, 'people', 'at-least']],
  121: [['participants', 80, 'people', 'at-least']],
  122: [
    ['area', 34, 'mm²'],
    ['gate-equivalents', 2.7, 'MGE'],
    ['clock-at-1.2V', 62, 'MHz'],
    ['clock-at-1.64V', 102, 'MHz', 'maximum'],
  ],
  123: [
    ['foundries', 3, 'foundries'],
    ['sent', 12, 'chips'],
    ['workshops', 8, 'sessions'],
    ['participants', 500, 'people'],
  ],
  124: [
    ['duration', 13, 'weeks'],
    ['area', 10, 'mm²'],
    ['packaged', 100, 'chips'],
    ['price', 15000, 'USD'],
  ],
  125: [['teams', 22, 'teams']],
  126: [
    ['teams', 12, 'teams'],
    ['countries', 7, 'countries'],
  ],
  128: [
    ['participants', 300, 'people', 'about'],
    ['indonesian', 50, 'people', 'about'],
    ['qualified-id', 26, 'people'],
    ['qualified-teams-id', 8, 'teams'],
  ],
  129: [['participants', 64, 'people']],
  130: [
    ['students', 40, 'people'],
    ['tapeouts', 39, 'tapeouts'],
  ],
  131: [
    ['students', 18, 'people'],
    ['duration', 90, 'minutes'],
    ['designs', 8, 'designs'],
    ['node', 130, 'nm'],
  ],
  132: [['students', 30, 'people', 'about']],
  133: [['students', 27, 'people']],
  134: [['participants', 250, 'people', 'about']],
  135: [
    ['h2-runs', 2, 'runs'],
    ['h2-tapeouts', 57, 'tapeouts'],
    ['tiny-tapeout', 553, 'designs'],
  ],
  136: [['tapeouts', 17, 'tapeouts']],
  137: [
    ['students', 76, 'people'],
    ['teams', 15, 'teams'],
    ['gds', 14, 'teams'],
    ['submitted', 5, 'teams'],
  ],
  138: [
    ['universities', 10, 'universities'],
    ['students', 120, 'people', 'at-least'],
  ],
  139: [
    ['participants', 90, 'people'],
    ['tapeouts', 75, 'tapeouts'],
  ],
  140: [['participants', 29, 'people']],
  141: [
    ['challenge-2', 18, 'analog-ip'],
    ['challenge-3', 16, 'projects'],
  ],
};

export function measurements(catalog: Catalog) {
  const result = [];
  for (const row of catalog.records) {
    if (row.kind === 'tapeout' && row.designs !== null) {
      const run = catalog.entries.find((e) => e.id === row.name.toLowerCase())!;
      result.push({
        id: run.id + '-designs',
        field: 'designs',
        value: row.designs,
        unit: 'designs',
        qualifier: row.starred ? 'asterisk' : 'exact',
        record: row.id,
        target: run.id,
        preview: run.id === 'tt01' ? 'tt01-projects' : undefined,
      });
    }
    if (row.kind !== 'metric') continue;
    const target = row.start === 115 ? 'tt09' : row.targets[0];
    if (row.start === 127) {
      for (const day of row.value.split('、')) {
        if (readDate(day).parts[0]?.precision !== 'day') throw new Error('invalid tape-in date');
        result.push({
          id: target + '-' + day,
          field: 'tape-in',
          value: day,
          unit: 'date',
          record: row.id,
          target,
        });
      }
      continue;
    }
    const values = claims[row.start];
    if (!values) throw new Error('unmapped metric at ' + row.start);
    const numbers = (
      row.value
        .replaceAll(',', '')
        .replace('两个班车', '2个班车')
        .match(/\d+(?:\.\d+)?/g) ?? []
    ).map(Number);
    for (const [field, value, unit, qualifier] of values) {
      if (!numbers.includes(value)) throw new Error(`metric ${row.start}: missing ${value}`);
      const subject = row.start === 141 ? row.targets[field === 'challenge-2' ? 0 : 1] : target;
      const alternate =
        row.start === 134
          ? {
              alsoReported: [
                { record: catalog.records.find((r) => r.start === 115)!.id, qualifier: 'at-least', value: 250 },
              ],
            }
          : {};
      result.push({
        id: subject + '-' + field,
        field,
        value,
        unit,
        qualifier: qualifier ?? 'exact',
        record: row.id,
        target: subject,
        ...alternate,
      });
    }
  }
  if (new Set(result.map((m) => m.id)).size !== result.length) throw new Error('duplicate observation');
  return result;
}
