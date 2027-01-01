# HiveFive: database layer

## Setup

1. Create a project at supabase.com.
2. In the Supabase SQL Editor, run the migration files in numeric order (`001_schema.sql` through `014_coding_challenge_leetcode_links.sql`), then run `supabase/seed.sql`. Migration `006_extras.sql` creates the `avatars` Storage bucket required for profile pictures. Migration `009_project_event_member_management.sql` enables project and event invitations and direct member additions. Migration `010_event_status_tracking.sql` adds administrator-managed event status, status history, and in-app status notifications. Migrations `011_coding_challenge.sql` and `012_coding_challenge_admin_leaderboard.sql` add the self-reported 12-week Coding Challenge, its RLS-protected progress/notes, and its public-field-only leaderboard. Migration `013_coding_challenge_open_ended.sql` removes calendar start/end dates and expiration; an administrator activates the challenge, and members can finish at their own pace. Migration `014_coding_challenge_leetcode_links.sql` fills missing official LeetCode links for all 60 seeded problems without overwriting admin-entered URLs. Sequential access, when enabled, unlocks each member's next week after completing earlier weeks. Problem difficulties remain unset until an administrator enters authoritative values. The existing daily reminders cron remains for event reminders and does not send challenge deadline notifications. If an existing project reports “Bucket not found” when uploading a profile picture, run `006_extras.sql` in its SQL Editor if it has not already been applied.
3. Register your own account (Authentication > Users > Add user), then make it Super Admin:

update user\_roles set role = 'super\_admin'
       where user\_id = (select id from profiles where email = 'you@example.com');


## Keys (for the app phases)

&#x20;   NEXT\_PUBLIC\_SUPABASE\_URL=
    NEXT\_PUBLIC\_SUPABASE\_ANON\_KEY=
    SUPABASE\_SERVICE\_ROLE\_KEY=   # server only
    BREVO\_API\_KEY=               # server only

`SUPABASE_SERVICE_ROLE_KEY` must be configured on the server for account deletion.


## Roadmap

1. Next.js app, authentication, basic dashboard
2. Events, calendar, search
3. Projects, registration
4. Reminder job, emails, in-app notifications
5. Admin panel, analytics, tasks, attachments and file storage
6. Testing, security review, deployment

## Run the app (phase 1)

1. Copy `.env.example` to `.env.local` and add your Supabase URL and anon (publishable) key.
2. In Supabase, Authentication > URL Configuration: set Site URL to `http://localhost:3000` and add redirect URL `http://localhost:3000/\*\*`.
3. `npm install`, then `npm run dev`, and open http://localhost:3000.
4. Open email links in the same browser you signed up or requested the reset in.

## Google sign-in

1. In Supabase, open Authentication > Providers and enable Google.
2. Create an OAuth 2.0 Client ID in Google Cloud Console.
3. Add the Supabase callback URL shown in the provider settings to the Google client's Authorized redirect URIs.
4. Paste the Google Client ID and Client Secret into Supabase.
5. In Supabase, Authentication > URL Configuration, keep the Site URL set to `http://localhost:3000` and add `http://localhost:3000/auth/confirm` to Redirect URLs.

For a deployed app, replace the localhost URLs with the deployed `NEXT_PUBLIC_SITE_URL` and configure the corresponding Google redirect URI.

## Reminders (phase 4)

1. Run `supabase/migrations/005\_notifications.sql`.
2. Add to `.env.local`: `SUPABASE\_SERVICE\_ROLE\_KEY` (secret key), `BREVO\_API\_KEY`, `EMAIL\_FROM=HiveFive <no-reply@your-verified-domain.com>` (use a sender verified in Brevo), and `CRON\_SECRET` (any long random text).
3. Restart, then trigger a run in PowerShell:
`Invoke-RestMethod http://localhost:3000/api/cron/reminders -Headers @{Authorization="Bearer YOUR\_CRON\_SECRET"}`
4. `vercel.json` runs it daily around 07:00 Sri Lanka time once deployed to Vercel.

