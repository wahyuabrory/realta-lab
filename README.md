# Realta Lab

A practice hotel for people who must learn Realta Rhapsody, the hotel system. You check in guests, sell food, buy soap, sign requests, close the night and repair wrong data. Nothing here touches a live hotel, and every person and guest is fictional.

![Home screen with the job list of a housekeeping manager](docs/home.png)

## What you can do

- **Open every program of the guide.** 929 program codes, with the same names and codes as Rhapsody.
- **Work as 28 people.** Each person has a menu, a job list and a position. A floor supervisor cannot approve, and a manager cannot approve their own request.
- **Follow one request through the hotel.** Request, approval, order, receiving, invoice, payment, ledger. Coworkers sign, refuse, or ask a question.
- **Solve 89 cases with wrong data.** Typing mistakes, two departments that do not agree, wrong setup, a power cut, and a last night with five random problems. Only the hotel data decides if a case is solved.
- **Learn a loyalty program.** A practice page with levels, points and rewards in the style of ALL Accor. Golf, driving range and club membership have their own people and stories.
- **Read the main flows.** The Learn page shows how work moves between departments. This is our reading of the guide, not text of Realta.
- **Come back each day.** New tasks, five questions, a weekly mission, levels, milestones and achievements.

| | |
|---|---|
| ![A manager checks a purchase request before signing](docs/approval.png) | ![A case where an approved request has a zero too many](docs/case.png) |
| The approval desk shows the stock and the normal maximum. You decide. | A case gives you a story, the people and three hints. |
| ![Occupancy, revenue, rooms and money](docs/dashboard.png) | ![Approval steps and the documents of one request](docs/trail.png) |
| The dashboard uses the same numbers as the reports. | Each document shows who signed and what comes next. |

It works on a phone too.

![Three phone screens](docs/phone.webp)

## Try it on your computer

You need [Node.js](https://nodejs.org) 22.19 or newer.

```sh
git clone https://github.com/wahyuabrory/realta-lab.git
cd realta-lab
npm install
npm run dev
```

Open the address that the terminal shows, normally `http://localhost:5173`. Your progress stays in the browser. The page says "Not saved to cloud yet", because the cloud part is optional.

### First ten minutes

1. Press **Choose a person** and take Dina at the front desk.
2. Do the first line of the job list: open your cashier.
3. Go to **Learn**, **Stories**, and start "The bar needs water". The colored bar on top always shows the next step and the next person.
4. Press `?` for the keyboard shortcuts. `Ctrl K` finds any program.

ADMIN can do everything and signs all levels at once. This is easy, but no real person works like that. Every password is `latihan`.

## How close is it to the real system

The program names, codes, buttons, fields and the order of the main work come from the official help site. These parts are made for practice, so check them with your own hotel:

- approval limits, positions, and the checks that a coworker does
- prices, recipes, stock and accounts
- the screen design, which is new and does not copy Rhapsody
- most setup programs (241 of 267), which share one general form with the fields of the guide

IT lab, Loyalty, stories, main flows, cases and the game do not exist in Realta.

## For developers

React and TypeScript in the browser, one Cloudflare Worker with accounts, and one row in D1 for each hotel. The whole hotel is one JSON value. Everybody can look at the sample hotel. To change something, a person logs in.

| Folder | What it has |
|---|---|
| `src/engine` | Hotel rules, no screen code: front office, outlets, night audit, accounting, approval, coworkers, cases, game |
| `src/ui` | Screens |
| `src/hotel` | The sample hotel: rooms, outlets, menu |
| `worker` | Accounts and cloud save |
| `tools` | Python scripts that turn the official help site into data |

**Your own hotel.** Copy `src/hotel/default.ts` to `private/hotel.ts` and change the rooms, outlets and menu. When that file exists, the worker gives it only to people who can open that hotel, and git ignores it. It is not in the app code.

**Guide pictures and field text.** They belong to Realta. The scripts in `tools` download them for your own use. Run them in this order: `toc.py`, `crawl.py`, `parse.py`, `images.py`, `ocr.py`, `pack.py`, `derive.py`, `guide.py`. Without them the practice programs work, but the guide panel is empty.

**Publish on Cloudflare.**

```sh
npx wrangler d1 create realta-lab          # put the new id in wrangler.jsonc
npx wrangler d1 execute realta-lab --remote --file worker/schema.sql
# Upgrading an older single-hotel database (table `state` -> `hotel`):
npx wrangler d1 execute realta-lab --remote --file worker/migrate-hotel.sql
npx wrangler secret put PASSCODE           # the password of the account admin. Use a long one
npx wrangler secret put SESSION_KEY        # a long random text. If it changes, every user needs a new password
npm run deploy
```

Run `schema.sql` again after an update: it only adds tables that do not exist. Then log in as `admin`, and open **Settings**, **Users** to make accounts. The app makes each password and shows it one time.

`AGENTS.md` has the rules for changes, for people and for coding agents.

## Credits

This is a private learning project. It has no link with Realta, and Realta Rhapsody is a product of its owner. The font is [Allo](https://allo.joshpuckett.me) by Josh Puckett, under the [SIL Open Font License](src/fonts/OFL.txt). Icons are from [Lucide](https://lucide.dev) and from this project.
