<div align="center">

<img src="public/icons/desk-192.png" width="84" height="84" alt="YODO">

# YODO

**A bilingual calendar, Markdown notebook and visual canvas for everyone.**

Link a task to its notes, schedule it across several dates and review your progress over the year. Use the app in Persian or English without creating an account.

English uses Gregorian dates and Sunday-first weeks. Persian uses Jalali dates and Saturday-first weeks. Changing languages preserves existing schedules. New monthly and yearly rules use the calendar active when you create them. The daily rollover and reminders follow Tehran time.

[Open YODO](https://yodo-demo.vercel.app/demo/?lang=en) · [Documentation](https://adlerzy.github.io/YODO/guide/) · [مستندات فارسی](https://adlerzy.github.io/YODO/guide/fa/) · [استفاده آنلاین فارسی](https://yodo-demo.vercel.app/demo/?lang=fa) · [GitHub Pages](https://adlerzy.github.io/YODO/) · [Get started](#get-started) · [What’s inside](#whats-inside) · [Static preview](#static-preview) · [راهنمای فارسی](#fa)

[![Release](https://img.shields.io/github/v/release/adlerzY/YODO?include_prereleases&style=flat-square)](https://github.com/adlerzY/YODO/releases) [![Stars](https://img.shields.io/github/stars/adlerzY/YODO?style=flat-square)](https://github.com/adlerzY/YODO/stargazers) ![Local-first](https://img.shields.io/badge/data-local--first-1ba76b?style=flat-square) [![Next.js 16.5.1](https://img.shields.io/badge/Next.js-16.5.1-black?logo=nextdotjs&style=flat-square)](package.json) ![Markdown](https://img.shields.io/badge/notes-Markdown-626262?logo=markdown&style=flat-square) ![Bilingual](https://img.shields.io/badge/languages-FA%20%2F%20EN-395f91?style=flat-square)

<img src="docs/personal-desk-banner.svg" alt="Illustration of the Personal Desk workspace: a monthly calendar, annual activity grid, and linked canvas cards" width="1040">

</div>

## What’s inside

| View | What it’s for |
| :--- | :--- |
| **Workspace** | Plan in Gregorian (English) or Solar Hijri (Persian) dates, check off or excuse tasks, and review weekly and monthly performance in the annual activity report. |
| **Knowledge Bank** | Write and organize Markdown notes. Link a task to a note, or show one note on several dates without creating copies. |
| **Canvas** | Arrange and connect text, blank cards, and existing notes on a dotted board. Keep multiple boards for separate projects. |
| **Search** | Use **Ctrl/⌘ + K** to search tasks, notes, and canvases. Expand repeated titles to choose the exact entry, or type `>` for commands. |
| **Explorer** | Switch vaults, organize folders, bookmark files, manage multiple tabs and work in a customizable layout. |
| **Calendar labels** | Highlight important days with category colors and local icons. Import custom PNG, JPEG or WebP icons without uploading them. |
| **Recovery** | Undo recent changes, manage archived/deleted items and export or import a backup. |

**Try it** — Open Knowledge Bank, select **+** and choose **New note**. Type a title and press Enter to write Markdown. Use **Ctrl/⌘ + K** outside the editor to find your note. The same shortcut inserts a link while editing Markdown.

Use the arrow keys to switch focused file tabs. **Home** and **End** jump to the ends of the strip. Closing a tab preserves the file and returns to the last visited tab. Closing the final tab opens the current section’s home view.

## Get started

Requires **Node.js 20.9 or later**. Run these commands in the project directory.

```bash
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). YODO starts with an empty workspace. For a production build, run `npm run build` followed by `npm start`.

Run `npm test` for the model tests. Run `node scripts/bench-annual.mjs` to compare the original day-by-day scan with the indexed report on 500 synthetic tasks. It checks for equal results before timing seven runs.

### Storage and hosting

- **Local mode is the default.** Your workspace is stored in this browser, on this device. Export a backup from Settings before clearing browser data or switching browsers.
- **Cloud mode is optional.** Private sign-in and sync require a configured backend and a Next.js server. See the [cloud setup guide](db/DESK-CLOUD-SETUP.md) and [reminder setup](docs/desk-reminders.md).
- **Static hosting** serves an empty, browser-only workspace. You can open a published site while the development computer is off. This edition has no sign-in, sync or reminders.

Backups contain readable JSON, including notes, boards and custom icons. Keep them private. Review the counts and type the confirmation phrase before replacing a workspace. If the saved data cannot be read, use **Download original** before restoring a valid backup. If another window has written a newer copy, save your draft separately before reloading.

A project path namespaces browser keys. Other apps served from the same origin can still access that storage. Use a dedicated origin for sensitive data. HTTPS images on canvases contact their hosts when displayed.

### Protected Next.js preview

For the main hosted edition, use a separate Next.js project on Vercel. This keeps the server routes available for future authenticated sync. Run `node scripts/prepare-desk-preview.mjs` to prepare an isolated source directory. The script prints its location and does not upload anything. Review the files and run `npm ci` and `npm run build` there before deployment. Transfer only the prepared source, excluding `.next` and `node_modules`.

The preview starts empty, omits local screenshots and keeps cloud and push configuration disabled. Enable Vercel Authentication for **All Deployments** before transferring files. Verify that signed-out requests require login and that the session and reminder endpoints report disabled services. Keep using the same protected hostname since each hostname has independent browser storage.

### Static preview

Replace `YODO` with your repository name. Use `--base-path=` for root hosting.

```bash
npm run build:pages -- --base-path=/YODO
npm run preview:pages
```

Open the printed URL and try `/YODO/#/bank`, `/YODO/#/board` and `/YODO/#/archive`. Refreshing preserves the route. A link to a file only works in a workspace containing that file. Move between browsers with a JSON backup.

The [public YODO app](https://yodo-demo.vercel.app/demo/) is available to everyone with browser-local editing and storage, without an account. Start with sample entries or organize your own work; your changes never affect other users, shared fixture data, or private cloud accounts. GitHub Pages remains the project introduction with a lightweight sample workspace with Gregorian and Jalali calendars, knowledge bank, canvas, archive and search, served from docs/. It has no application API, login, editor, or personal data. Its curated sample fixture can be updated by the repository owner; see [demo maintenance](docs/demo/OWNER.md). The manual static-build workflow is for self-hosting verification only and does not publish to the official showcase.

<a id="fa"></a>

## راهنمای فارسی

هفته در فارسی از شنبه و در انگلیسی از یکشنبه آغاز می‌شود. تغییر زبان، برنامه‌های قبلی را جابه‌جا نمی‌کند. تکرارهای ماهانه و سالانهٔ جدید از تقویم زمان ساخت پیروی می‌کنند. مبنای تغییر روز و یادآورها ساعت تهران است.

میز کار، تقویم شمسی در فارسی و میلادی در انگلیسی، یادداشت‌های Markdown و بوم تصویری را کنار هم قرار می‌دهد. برای شروع، با Node.js نسخهٔ ۲۰٫۹ یا بالاتر، `npm ci` و سپس `npm run dev` را اجرا کن و [میز کار محلی](http://localhost:3000) را باز کن. نسخهٔ محلی دادهٔ نمونه دارد. برای ساخت و اجرای نسخهٔ نهایی از `npm run build` و `npm start` استفاده کن.

در بانک دانش، + یک تب خالی باز می‌کند. یادداشت تازه بساز و بعد از نوشتن عنوان، Enter بزن. کلیدهای جهت بین تب‌ها حرکت می‌کنند. بستن تب فعال تو را به تب قبلی و بستن آخرین تب به خانهٔ همان بخش برمی‌گرداند. بیرون از ویرایشگر، Ctrl/⌘ + K جستجو را باز می‌کند و داخل متن برای درج پیوند است.

**ذخیره و بازیابی** — داده‌ها در مرورگر همین دستگاه می‌مانند. پیش از پاک‌کردن داده‌های مرورگر یا جابه‌جایی دستگاه، از تنظیمات ← داده‌ها و پشتیبان خروجی JSON بگیر. این فایل خواناست و متن یادداشت‌ها، بوم‌ها و آیکون‌های شخصی را در بر می‌گیرد. آن را خصوصی نگه دار. پیش از جایگزینی، شمارش موارد را بررسی کن و عبارت تأیید را بنویس. اگر داده خوانده نشد، اول نسخهٔ خام را بگیر. اگر پنجرهٔ دیگری تغییرات را ذخیره کرد، متن تازه را پیش از بارگذاری مجدد کپی کن.

**پیش‌نمایش خصوصی Next.js** — برای میزبانی اصلی، از پروژه‌ای جدا در Vercel با احراز هویت برای همهٔ استقرارها استفاده کن. دستور `node scripts/prepare-desk-preview.mjs` یک پوشهٔ مستقل می‌سازد و چیزی ارسال نمی‌کند. پس از بررسی، در همان پوشه `npm ci` و `npm run build` را اجرا کن. فقط سورس آماده را منتقل کن و پوشه‌های `.next` و `node_modules` را کنار بگذار. این نسخه از فضای خالی شروع می‌کند، تصاویر محلی را ندارد و همگام‌سازی و ارسال اعلان سرور در آن خاموش می‌ماند. برای دسترسی به داده‌های همان مرورگر، همیشه از یک نشانی ثابت استفاده کن.

**نسخهٔ Pages** — [دستورهای پیش‌نمایش](#static-preview) را با نام مخزن خودت اجرا کن و مسیر `/YODO/#/bank` را امتحان کن. سایت پس از انتشار با رایانهٔ خاموش هم در دسترس است. هر مرورگر از فضای خالی شروع می‌کند. این نسخه ورود، همگام‌سازی و یادآور ندارد. برنامه‌های دیگر روی همان مبدأ می‌توانند به حافظهٔ مرورگر دسترسی داشته باشند. برای داده‌های حساس از مبدأ مستقل استفاده کن. نمایش تصویر اینترنتی در بوم، درخواستی به میزبان تصویر می‌فرستد.

اجرای `npm test` تست‌ها و `node scripts/bench-annual.mjs` مقایسهٔ محاسبهٔ سالانه با ۵۰۰ کار آزمایشی را انجام می‌دهد. گردش‌کار GitHub به‌صورت دستی اجرا می‌شود و انتشار پیش‌فرض خاموش است.

---

[Third-party assets and release checklist · دارایی‌ها و بررسی پیش از انتشار](THIRD_PARTY_NOTICES.md)
