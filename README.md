<div align="center">

<img src="public/icons/desk-192.png" width="84" height="84" alt="YODO">

# YODO

A calendar, a knowledge bank and a canvas in one workspace.

[Open YODO](https://yodo-demo.vercel.app/demo/?lang=en) · [English docs](https://adlerzy.github.io/YODO/guide/) · [Project website](https://adlerzy.github.io/YODO/) · [<img src="docs/assets/iran-lion-sun.svg" width="18" alt="Persian"> فارسی](README.fa.md)

[![Release](https://img.shields.io/github/v/release/adlerzY/YODO?include_prereleases&style=flat-square)](https://github.com/adlerzY/YODO/releases) [![Stars](https://img.shields.io/github/stars/adlerzY/YODO?style=flat-square)](https://github.com/adlerzY/YODO/stargazers) ![Local-first](https://img.shields.io/badge/data-local--first-1ba76b?style=flat-square) [![Next.js 16.5.1](https://img.shields.io/badge/Next.js-16.5.1-black?logo=nextdotjs&style=flat-square)](package.json) ![Markdown](https://img.shields.io/badge/notes-Markdown-626262?logo=markdown&style=flat-square) ![Bilingual](https://img.shields.io/badge/languages-FA%20%2F%20EN-395f91?style=flat-square)

<img src="docs/personal-desk-banner.svg" alt="YODO workspace: monthly calendar, annual activity and connected notes" width="1040">

</div>

## Why I built YODO

I wanted one place to keep track of my projects, daily tasks and the things I learn. A task should be able to link to a note, a note should be easy to find again, and the calendar should tell me what I actually got done.

That is how YODO started. I built it for my own workflow and decided to make it available to everyone. The interface borrows some ideas from Obsidian, but the focus is on connecting your notes and plans to your day-to-day work.

## What's inside

| | |
| :--- | :--- |
| Workspace | Monthly calendar, daily tasks, recurring routines and an annual activity report. |
| Knowledge bank | Markdown notes, folders, bookmarks and multiple file tabs. Link notes to tasks and dates without duplicating them. |
| Canvas | Connect notes and cards on separate visual boards for your projects. |
| Search | Find tasks, notes and boards with `Ctrl / Cmd + K`. Type `>` for commands. |
| Layout | Adjustable workspace and folder layouts, with desktop, tablet and mobile support. |
| Calendar labels | Custom colors and icons for important days, including imported PNG, JPEG and WebP icons. |
| Recovery | Undo recent changes, manage archived items and export or restore JSON backups. |

YODO supports English and Persian, including Gregorian and Jalali calendars, left-to-right and right-to-left layouts. Switching languages keeps your schedules intact. New monthly and yearly recurrence rules use the selected calendar; daily rollover uses Tehran time.

## Use it

[Open YODO](https://yodo-demo.vercel.app/demo/?lang=en) in your browser. No account is needed. The sample workspace is there to try the actual tools; you can edit it or start fresh.

Your changes are stored in your own browser. They do not change the sample workspace for anyone else, and they do not sync across devices. Export a backup before clearing site data or moving to another browser.

The [GitHub Pages site](https://adlerzy.github.io/YODO/) introduces the project; the online app on Vercel is where you can edit and use it.

To postpone an unfinished task or continue a completed one, use the calendar icon beside it. Select several tasks with Ctrl / Cmd or selection mode and choose **Move / continue**. Moving changes only the selected unfinished occurrence; continuing adds a new pending occurrence while preserving its original status. Both support undo.

## Run locally

Node.js 20.9 or later is required (22 recommended).

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). For a production build, run `npm run build` and then `npm start`.

```bash
npm test
node scripts/bench-annual.mjs
```

The benchmark checks report equality before comparing the indexed annual report with the original day-by-day scan on synthetic tasks.

For static self-hosting:

```bash
npm run build:pages -- --base-path=/YODO
npm run preview:pages
```

Replace `YODO` with your own repository path, or use `--base-path=` for root hosting. Cloud sync and reminders need a separately configured server: [cloud setup](db/DESK-CLOUD-SETUP.md) · [reminders](docs/desk-reminders.md).

## Feedback

This is still an early version. If something feels slow, awkward or unnecessary, or you have an idea for a better workflow, feel free to [open an issue](https://github.com/adlerzY/YODO/issues).

[Contributing](CONTRIBUTING.md) · [Releases](https://github.com/adlerzY/YODO/releases) · [Third-party notices](THIRD_PARTY_NOTICES.md)
