# NCAA Bracket Challenge 2026

Bracket game for the 2026 NCAA men's water polo championship (Dec. 4–6, San Diego).
Next.js on Vercel, Supabase for sign-in and data.

- **My Bracket**: one bracket per email. Predict the score of all 7 games; the higher score advances. Editable until the first game (Dec 4, 3 p.m. ET).
- **Rules**: winners 2/4/8 by round; score guess 1 + 1 + 1 (winning margin, only with the right winner) + 2 (exact).
- **Live Bracket**: pulls scores from the official ncaa.com bracket page every 30 minutes, Dec 4 3 p.m. ET to Dec 6 9 p.m. ET, and after that for up to a week while any game (such as the championship) isn't final yet (admins can pull any time).
- **Leaderboard**: ties broken by correct winners, then correct winning margins, then exact scores.
- **Admin** (`/admin`, emails in `ADMIN_EMAILS`): fix a score by hand and pin it ("Manual") if ncaa.com is wrong or down.

## Setup
1. Apply `supabase/migrations/*.sql` to the Supabase project.
2. Store a random secret: `insert into private.app_config values ('app_secret', '<secret>');`
3. In Supabase Auth settings, turn **off** "Confirm email" (or add custom SMTP).
4. Set the env vars in `.env.example` on Vercel (`APP_SECRET` = the same secret).

## Develop
`npm install`, `npx supabase start`, copy `.env.example` to `.env.local`, `npm run dev`. `npm test` runs the scoring, parser and name-filter tests.
