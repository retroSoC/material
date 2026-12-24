import { getCollection } from 'astro:content';
import type { APIRoute } from 'astro';
import { languages, type Language } from '../../../../schemas/archive';
import { listing } from '../../lib/records';
import { fold } from '../../lib/browse';

export function getStaticPaths() {
  return languages.map((lang) => ({ params: { lang }, props: { lang } }));
}

// A language-specific, on-demand quick lookup. The publication renderer's
// isolated inputs keep the same boundary as the corresponding static pages.
export const GET: APIRoute<{ lang: Language }> = async ({ props: { lang } }) => {
  const bodies = new Map((await getCollection('wiki')).map((doc) => [doc.id, doc.body]));
  const items = (['wiki', 'news', 'timeline'] as const).flatMap((section) =>
    listing(section, lang).map((row) => ({
      url: row.url,
      name: row.title,
      kind: row.section,
      info: row.label,
      terms: fold(row.meta.text + ' ' + (section === 'wiki' ? (bodies.get(row.id + '/' + lang) ?? '') : '')),
      aliases: 'name' in row.item ? row.item.aliases.map(fold) : [],
    })),
  );
  return Response.json(items);
};
