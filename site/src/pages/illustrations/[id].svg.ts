import type { APIRoute } from 'astro';
import { archive } from '../../lib/catalog';
import { drawChip } from '../../lib/illustration';

export function getStaticPaths() {
  return archive.entities.map(({id}) => ({ params: { id } }));
}

export const GET: APIRoute = ({ params }) =>
  new Response(drawChip(params.id!), { headers: { 'Content-Type': 'image/svg+xml' } });
