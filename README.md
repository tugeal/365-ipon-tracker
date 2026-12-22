# 365 ipon tracker

## Setup
1. Create a Supabase project. Run `supabase/schema.sql` in the SQL Editor.
2. Authentication: **turn off new user sign-ups**, then add two users with strong, different passwords.
3. Run the `insert` at the bottom of `schema.sql` with their user IDs.
4. Put your project URL and publishable key in `js/config.js`.
5. Push to GitHub and import into Vercel (no build command).

## Test before using
- Each of you can tap only your own coins, and sees the other's after reopening.
- A third account that isn't in `members` sees nothing.
- Check one phone and one laptop.

Also turn on 2-step verification for your Supabase, GitHub and Vercel accounts.
