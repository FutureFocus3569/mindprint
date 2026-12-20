# Mindprint

Discover the uniqueness of your mind. A calm, trustworthy place to explore how minds differ and make a Mindprint, an artwork drawn from how you experience the world.

## What's here (first slice of the MVP)

- Homepage, library of minds (15 characteristics, Aphantasia fully written) and characteristic pages with evidence panels
- The Mindprint journey: 36 reflective questions across 12 parts of the mind, no scores, no diagnosis
- A generative Mindprint artwork (`src/lib/mindprint/engine.ts`): the same answers always draw the same print
- Share card download, chosen traits only
- Comfort settings: light/dark, motion, text size, extra-readable font, low stimulation
- Answers are stored only in the visitor's browser until accounts are added

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Not built yet

Accounts and saving (Supabase), waitlists, the founding circle, the editorial dashboard and content pipeline, payments.

## Private preview

Set the `PREVIEW_PASSWORD` environment variable (for example in Vercel → Settings → Environment Variables) and every page asks for that password. Remove it to open the site.
