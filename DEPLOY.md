# Test and deploy

## Test with two accounts (Super Admin, and a Member in a private window)
- Member can create an event, and both can see it.
- Member can't edit others' events or open /admin.
- Join a project, register for an event, fill a limited event.
- Suspend the Member: their data disappears. Reactivate.
- Run `npm run build` and fix any errors before deploying.

## Deploy
1. Replace any keys that were ever shared.
2. Push the folder to a **private** GitHub repository. `.env.local` is ignored; check it isn't listed.
3. Import the repository in Vercel. Add every `.env.local` variable under Environment Variables, with a new `CRON_SECRET`.
4. Set `NEXT_PUBLIC_SITE_URL` to your Vercel address, then redeploy.
5. In Supabase, Authentication > URL Configuration: set Site URL to that address and add `https://your-app.vercel.app/**`.
6. Verify an email sender in Brevo and set the server-side `BREVO_API_KEY` and `EMAIL_FROM` values. Configure Brevo as Supabase's custom SMTP provider separately if you also want Supabase authentication emails delivered through Brevo.
