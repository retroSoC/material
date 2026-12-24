import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';

export const collections = {
  wiki: defineCollection({ loader: glob({ pattern: '**/*.md', base: './content/wiki' }) }),
};
