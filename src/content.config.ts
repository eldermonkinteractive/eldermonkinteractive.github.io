import { defineCollection } from 'astro:content';
import { file } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Content collections for the studio site. Source of truth is src/data/*.json.
 *
 * Placeholder rule: any unconfirmed value is the literal string "TODO".
 * Schemas accept "TODO" so the build stays green; components hide TODO values
 * (see src/lib/todo.ts) and `npm run todos` lists what is still open.
 */

const TODO = 'TODO';
const text = z.string().min(1);

const urlOrTodo = z
  .string()
  .min(1)
  .refine(
    (v) => v.includes(TODO) || URL.canParse(v) || v.startsWith('mailto:') || v.startsWith('/'),
    { message: 'Must be a URL, a site-relative path, or contain TODO' },
  );

const emailOrTodo = z.union([z.literal(TODO), z.email()]);

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const parseSingle = (id: string) => (raw: string) => [{ id, ...JSON.parse(raw) }];

const studio = defineCollection({
  loader: file('src/data/studio.json', { parser: parseSingle('studio') }),
  schema: z.object({
    name: text,
    founder: text,
    founded: text,
    tagline: text,
    pitch: text,
    about: text,
    stats: z
      .array(
        z.object({
          value: z.number(),
          prefix: z.string(),
          suffix: z.string(),
          label: text,
        }),
      )
      .min(2)
      .max(4),
    location: text,
    // Formspree form ID (the part after formspree.io/f/). Both site forms post here.
    formspree: z.union([z.literal(TODO), z.string().regex(/^[A-Za-z0-9]+$/, 'Formspree form ID, e.g. xyzabcde')]),
    links: z.object({
      email: emailOrTodo,
      itch: urlOrTodo,
      linkedin: urlOrTodo,
      playstore: urlOrTodo,
      x: urlOrTodo,
      deck: urlOrTodo,
    }),
  }),
});

const projects = defineCollection({
  loader: file('src/data/projects.json', {
    parser: (raw: string) =>
      (JSON.parse(raw) as Array<{ slug: string }>).map((p) => ({ id: p.slug, ...p })),
  }),
  schema: z.object({
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'kebab-case slug'),
    order: z.number().int(),
    title: text,
    tagline: text,
    genre: text,
    platforms: z.array(text).min(1),
    engine: text,
    status: text,
    accent: z.enum(['primary', 'secondary']),
    art: z.enum(['onebit', 'chess']),
    summary: text,
    features: z.array(text).min(1).max(6),
    facts: z.object({ release: text, team: text, stores: text }),
    links: z.object({
      store: urlOrTodo,
      itch: urlOrTodo,
      trailer: urlOrTodo,
      presskit: urlOrTodo,
    }),
    // Showcase slot on the home page: a Steam capsule / key art image and/or a
    // gameplay clip (mp4/webm/gif), both files in public/. Placeholder until set.
    media: z.object({
      image: z.string().min(1),
      video: z.string().min(1),
      alt: text,
    }),
  }),
});

const services = defineCollection({
  loader: file('src/data/services.json'),
  schema: z.object({
    order: z.number().int(),
    title: text,
    blurb: text,
    tags: z.array(text).max(4),
  }),
});

const games = defineCollection({
  loader: file('src/data/games.json', {
    parser: (raw: string) =>
      (JSON.parse(raw) as Array<{ year: number | string; title: string }>).map((g) => ({
        id: `${g.year}-${slugify(g.title)}`,
        ...g,
      })),
  }),
  schema: z.object({
    year: z.union([z.number().int().min(2018).max(2100), z.literal(TODO)]),
    title: text,
    engine: text,
    team: z.union([z.number().int().positive(), z.literal(TODO)]),
    role: text,
    context: text,
    itchUrl: urlOrTodo,
  }),
});

const achievement = defineCollection({
  loader: file('src/data/achievement.json', { parser: parseSingle('achievement') }),
  schema: z.object({
    placement: text,
    event: text,
    date: text,
    game: text,
    summary: text,
    role: text,
    team: text,
    links: z.object({ play: urlOrTodo, video: urlOrTodo }),
  }),
});

const team = defineCollection({
  loader: file('src/data/team.json', {
    parser: (raw: string) =>
      (JSON.parse(raw) as Array<{ slug: string }>).map((m) => ({ id: m.slug, ...m })),
  }),
  schema: z.object({
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'kebab-case slug'),
    order: z.number().int(),
    name: text,
    role: text,
    bio: text,
    skills: z.array(text).max(5),
    photo: z.string().min(1),
    links: z.object({ linkedin: urlOrTodo, itch: urlOrTodo, site: urlOrTodo }),
  }),
});

export const collections = { studio, projects, services, games, achievement, team };
