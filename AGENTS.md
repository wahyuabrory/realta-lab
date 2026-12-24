# Realta Lab

Practice copy of Realta Rhapsody, a hotel system. The learner trusts it, so a wrong rule teaches a wrong job.

## Truth

- The official guide decides names, codes, buttons, fields and flow. Look up a program in `public/spec/<module>.json` before you change it. Git ignores that folder and `public/guide`, because the text and pictures belong to Realta. The scripts in `tools` make them (see README). Keep the exact program code and button text: missions, stories, button access and `src/gen/buttons.json` match on them.
- The guide does not give approval limits, coworker checks, prices or transaction types that start with 9. These are practice values. Say so in the screen text and in reports.
- Everything outside Rhapsody (IT lab, stories, cases, game, `Work as`) stays outside the program screens.

## Hotel state

- The whole hotel is one JSON `DB` (`src/engine/db.ts`). `run(pid, act, fn)` in `src/ui/store.ts` is the only way to change it: it copies, applies the rule, writes the log, then runs the coworkers and the game. A failed rule throws with `need` or `fail`, and the old state stays.
- Players have saved work in the cloud and in the browser. Add new fields as optional, and fill old hotels in `src/engine/up.ts`. Keep every existing row.
- Log rows with note `office` are from coworkers. The game does not count them.
- The cloud limit is 1.9 million characters. `sim.ts` trims old rows, and `store.ts` packs big hotels with gzip.

## Approval

- `approve.ts` builds the list of signatures when a document is sent (`need`), and records them (`apv`). Change rules there, not in a screen.
- ADMIN signs all levels. Cases refuse the signature of ADMIN.
- A new document type needs `TX` in `acct.ts`, a type in `TYPE`, a row in table `GSM01000`, and a next step in `nextStep` of `office.ts`.

## Learning content

- Stories are in `roles.ts` (`FLOWS`) and `stories.ts`, cases in `cases.ts`, `cases-daily.ts` and `cases-more.ts` (tools in `casekit.ts`), missions in `missions.ts`. A step is a program code, an action name and the people who may do it. After a change, play the steps in the app and see the mark move.
- A case has `make` (breaks the data) and `todo` (what is still wrong). `todo` reads only hotel data, never the path the player took. `make` must work on a hotel of any age.

## Hotels

The sample hotel is in the app code. `private/hotel.ts` is not: `vite.config.ts` writes it to `/hotel/<id>.json`, and the worker gives that file only to accounts that can open the hotel. Never import it in `src`, because everybody can read the app code. `src/hotel/index.ts` reads the account and the chosen hotel before the first screen. Each hotel has its own save: a browser key for each account, and one row in table `hotel` that all its accounts share. Read rooms, outlets, venues and menu from the profile. Test a change on both: `SAMPLE=1 npm run build` uses the sample. Real names, guest data, addresses of devices and passwords stay out of git, also in `private/`.

## Accounts

- `me` in the store is the account of Realta Lab. `db.user` is a practice person of the hotel. Do not mix them.
- A visitor has no account and sees the sample hotel. `run` keeps no change of a visitor and opens the login window. Only the practice login (pid `login`) works.
- The worker is the real gate. It lists what is public, and everything else needs a login. A new public file needs a place in `PUBLIC` in `worker/index.ts`.
- The admin has no row in table `user`. Its password is the secret `PASSCODE`.

## Screens

- Build from `kit.tsx` and `list.tsx`. A new list program is one entry in `more.tsx` or `club.tsx`.
- Light and dark come from `light-dark()` and the `color-scheme` of the page. Keep `cssTarget` in `vite.config.ts`: with an older target the build breaks the theme switch, and dev mode does not show it. Test a theme change with the real control on the built app.
- Colors come from the variables in `style.css`. Chrome is neutral, `--h` is the hue of a department, yellow is the main action and the good state, and there is no green. Six font sizes: 12, 14, 16, 20, 28, 44.
- Every control works with the keyboard, has a name, and fits a 320 px screen.
- Text is simple English: short sentences, one idea each, no exclamation marks.

## Finish

- `npm run typecheck` is clean, and the changed flow is played in a browser on a wide screen and a phone screen.
- Commits use Conventional Commits: `feat(engine): add stock take approval`. Write only the change in the message, with no tool or co-author lines.
- Publish with `npm run deploy` when the owner asks. It replaces the live app that has the owner's saved hotel.
