# 365 ipon tracker

## Setup
1. Supabase SQL Editor: run `supabase/schema.sql` (skip if already done), then `supabase/002_trackers.sql` once.
   Then run `supabase/003_history.sql` once (history log).
   For your existing duo, run the `members` insert at the bottom of schema.sql BEFORE 002.
2. Google Cloud Console: create an OAuth client (Web). Add the redirect URI shown in Supabase under Authentication > Providers > Google.
3. Supabase: enable Google with that client ID and secret, turn new sign-ups ON, and turn the Email provider OFF.
4. Supabase > Authentication > URL Configuration: set Site URL to your Vercel address.
5. In Google's consent screen settings, publish the app so others can sign in.
6. Keep your own `js/config.js`, push, and let Vercel deploy.

## Test before inviting people
- Use 3 accounts in 2 trackers: neither tracker can see the other.
- Join, leave, rejoin, replace the code, delete an account.
- Your old account signs in with Google and still has its coins.
