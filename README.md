# CraftBridge — Frontend Starter
## What this is
Starter website for CraftBridge. Works with the Supabase project you already created (6 tables + 2 buckets + admin user).

## 1. Paste your Supabase keys
Open `assets/js/config.js` and replace:
- SUPABASE_URL = your Project URL (Supabase > Settings > API > Project URL)
- SUPABASE_ANON_KEY = your Publishable key (Supabase > Settings > API > Publishable key — old name: anon key)
Save the file. Never paste service_role / Secret key here.

## 2. Test on your laptop (optional)
- Install VS Code + Node.js if you haven't
- Open this folder in VS Code, right-click index.html > Open with Live Server, or run: npx serve .
- Or just double-click index.html — directory will load once keys are pasted.

## 3. Upload to GitHub
1. github.com > New Repository > Name: craftbridge > Public > Create
2. Click "uploading an existing file" > Drag ALL files from this folder (index.html + assets/) > Commit
3. Check repo shows index.html at top level (not inside another folder).

## 4. Deploy on Netlify (no domain needed yet)
1. netlify.com > Add New Site > Import an existing project > GitHub > Choose craftbridge repo
2. Build command: leave blank. Publish directory: . (dot) or leave blank / set to /
3. Deploy. You get a free link like craftbridge-xxx.netlify.app — share that for testing.
4. Later: Netlify > Domain Management > Add Custom Domain > craftbridge.ng > Copy DNS to WhoGoHost > Enable HTTPS.

## 5. Uploads (real hosting only)
- ID photo: supabase.storage.from('id-documents').upload(user.id + '/id.jpg', file) — private, admin only
- Profile photo: supabase.storage.from('workman-photos').upload(user.id + '/profile.jpg', file) — public
- Add <input type="file"> in register form when you add this. Starter shows ID number field for now.

## 6. Security reminder
- Public directory MUST use workmen_public view (already in app.js). Never query raw workmen table publicly.
- Referee phone + ID number = admin only (admin tab queries raw workmen table, gated by role check + RLS).
- Change demo admin password before public launch.

## Files
- index.html — UI
- assets/css/style.css — styling
- assets/js/regions.js — Africa regions (NG, GH, KE, ZA, EG, ET, TZ, UG, MA, SN, CM, CI, AO, ZM, ZW, RW + expand from africa_regions.json in Developer Pack)
- assets/js/config.js — YOUR keys go here
- assets/js/app.js — Auth, directory, register, jobs, admin approve/reject
