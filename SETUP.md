# Setting up the class server

Shop Defense works without any setup in **demo mode**: saves, the class list and the
leaderboard stay in one browser. That's fine for trying it out on your own computer.
For a class on Chromebooks, connect it to a free Supabase project (about 10 minutes, once).

## 1. Make the Supabase project

The game is set up for the school's shared Supabase project (the one Fundy Road Garage and
Blomidon Millworks use). Their tables are named `frg_...` and `acm_...` and Shop Defense's are
`sd_...`, so the games never touch each other's data. One project for every game also keeps you
under the free plan's limit of two active projects. To use it, skip steps 1, 3 and 4 below: just
run `supabase/schema.sql` in that project (step 2), check Realtime (see the end of this file), and
make your class again on the teacher page (classes in an old project don't move across).


1. Go to supabase.com, sign in and make a **New project** (the free plan is fine).
   Pick a region near your school.
2. In the project, open **SQL Editor**, click **New query**, paste all of
   `supabase/schema.sql` and click **Run**. It is safe to run again later.
3. Open **Project Settings > API Keys**. Copy the key: on the **Legacy API Keys** tab, the
   **anon public** key (starts with `eyJ`) if it's there, otherwise the **Publishable key**
   (starts with `sb_publishable_`). Never use the secret or service_role key.
4. Open **Project Settings > Data API** (or **API**) and copy the **Project URL**
   (like `https://abcdefgh.supabase.co`).

## 2. Connect the game

Open `js/config.js` and paste them in:

```js
SD.CONFIG = {
  supabaseUrl: "https://abcdefgh.supabase.co",
  supabaseKey: "eyJhbGciOi...",
  coopHz: 8
};
```

Then bump `js/config.js?v=` in `index.html` and `teacher.html`.

## 3. Host the game on a normal website

Pages on claude.ai can't connect to other servers, so the claude.ai copy always stays in
demo mode. Host the game folder with GitHub Pages:

1. GitHub Pages is free for **public** repositories (private ones need GitHub Pro, free for
   teachers through GitHub Education). To make it public: the repository's **Settings > General >
   Danger Zone > Change visibility > Public**. Nothing secret is in the code: the Supabase key in
   `js/config.js` is meant to be public, and passwords and PINs live only (hashed) in Supabase.
2. **Settings > Pages**: under **Build and deployment**, choose **Deploy from a branch**, branch
   `claude/practical-lamport-3p8mps`, folder `/ (root)`, and **Save**.
3. After a minute the game is at `https://<your-user>.github.io/shop-defense/` and the teacher page
   at `.../shop-defense/teacher.html`. Every push to that branch updates it.

GitHub Pages has no limit on players. Its soft limits (100 GB of downloads a month, 1 GB per site)
are far above what a class uses: the whole game is about a quarter of a megabyte.

To use a Google Site as the class's front page, add a button or link to the game's address.
Avoid embedding the game inside the Google Site: Chromebooks can block saving in an embedded frame.

Check from a student Chromebook that the school's web filter allows the game's address and
`*.supabase.co`.

## 4. Make your class

Open `teacher.html` on the hosted site (the game's address with `/teacher.html` at the end).
Under **Make a new class**, type a class name and a teacher password. You get a
6-letter class code. One class per period works well.

Students open the game, go to the store, click **Class** and type the class code,
their first name and a 4-number PIN they make up. Their progress then saves to the class,
so they can switch Chromebooks. If a student forgets their PIN, click **New PIN** next to
their name.

On the teacher page you can:
- see each student's furthest level, board quality, clean boards, defenses, waves held,
  hand skills, safe starts (gear on in the first 10 seconds) and badges,
- set the **level goal** (average stars and average board quality needed to move on),
- download everything as a CSV.

## Playing together online

In the Class panel, one student clicks **Host a game** and reads out the 4-letter room code.
The other types it and clicks **Join**. The host runs the game (their tools, coins and level);
the friend plays as player 2. The friend's own clean boards, defenses and badges count for them,
and the coins from each wave held go into their own save. Leaving puts them back in their own game.

Supabase's free plan allows about 100 live messages a second for the whole project.
One pair playing together uses about 6 to 15, so about 6 pairs can play online at the same
time on the free plan. For more, lower `coopHz` in `js/config.js` (5 still plays fine) or use a
paid plan. Playing two on one keyboard (the **2 players** button) needs no server at all.

## If something doesn't work

- **"Can't reach the class server"**: check the Project URL in `js/config.js` (no extra `/rest/v1`
  at the end) and that the project isn't paused (free projects pause after a week without use;
  open the dashboard and click **Restore**).
- **"Could not find the function"**: the SQL didn't run fully. Run `supabase/schema.sql` again.
- **Signing in works but playing together doesn't connect**: in Supabase, open **Realtime >
  Settings** and make sure public channels are allowed (not "private channels only"). If you used
  the publishable key, try the legacy anon key instead.

## Privacy

Only a first name and PIN are stored (the PIN is hashed). Ask students to use a first name or a
nickname, not their full name. Removing a student on the teacher page deletes their progress.
Too many wrong PINs lock that name for 10 minutes; too many wrong teacher passwords lock the class
for 10 minutes.
