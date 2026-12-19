# UPRISE Study Planner

Build UPRISE, a polished, genuinely functional, mobile-first student productivity web app for the IAIB 2026 Buildathon. Brand: UPRISE; tagline: RISE BEYOND YESTERDAY. This is a study-management/productivity app, NOT the user's separate AI Learning Hub. Prioritize working interactions and data integrity over decorative mockups. No login or signup. Persist all user data locally (localStorage/IndexedDB); include export/import backup. Do not require paid APIs, API keys, or paid services. Do not display controls that do nothing; if a feature cannot be implemented fully, label its limitation honestly and provide a working alternative.

REQUIRED BUILDATHON FEATURES:
1) Dashboard: today's study time, completed tasks, daily/weekly/monthly goal progress, streak, recent activity, upcoming timetable items, quick actions; all values derived from actual saved data, not hardcoded.
2) Planner/task manager: create, edit, delete tasks; subject, topic, due date, priority, estimated duration, status; search, filters, sorting; mark complete; persist.
3) Study timer/sessions: start, pause, resume, reset, finish; selectable subject/topic and session type; elapsed time must remain accurate across tab changes/reloads where practical; save completed sessions to history; manual session entry with date and duration; prevent accidental duplicate saves.
4) Goals: daily, weekly, monthly and custom goals; create/edit/delete; track from actual sessions and tasks; progress indicators; reminders/overdue state.
5) Timetable: add/edit/delete recurring weekly schedule blocks; day/time/subject; upcoming schedule shown on dashboard.
6) History: session history with date/subject/duration; search/filter; edit/delete entries; totals by day/week/month.
7) Focus mode: distraction-minimal timer with pause/resume/end and saved session.
8) Progress/analytics: charts and summaries based on real stored data; subject breakdown and trends.
9) Notifications/reminders: working in-app reminders and browser notifications only after explicit permission; gracefully handle unsupported/denied permission; do not pretend notifications were sent.
10) Settings: profile display name, theme, reminder preferences, data export/import, clear data with confirmation.

ADDITIONAL STUDY-FRIENDLY TOOL:
11) Study material upload: allow selecting local supported files (at minimum .txt and .csv; add PDF only if extraction works reliably without external API). Show file name, size, preview extracted content, remove/replace. From extracted text, provide genuinely working tools to create a structured table and a simple editable mind map (nodes/branches) from headings/bullets or user-entered text. Allow copy/export of generated content. Do not claim AI generation unless a real model is connected; use transparent rule-based extraction. Keep this feature lightweight and local, because time and free-tier constraints matter.

UX/QUALITY:
- Premium, distinctive, modern tech-startup visual design; excellent mobile layout, responsive desktop sidebar/mobile bottom nav, accessible labels, clear empty states, validation, confirmations, loading/error states.
- Every button, tab, filter, modal, timer, upload, export/import and navigation item must work.
- Avoid placeholder cards, fake charts, fake notifications, dead links and "coming soon" pages.
- Use a simple maintainable architecture and reliable dependencies. Do not add backend/database/auth.
- Test the main flows end-to-end: add task -> dashboard updates; run timer -> session history and dashboard totals update; create goal -> progress updates; add timetable -> dashboard upcoming schedule updates; upload text/CSV -> preview -> create table/mind map -> edit/export; export then import backup restores data.
- At completion, report precisely which features are implemented and tested, any limitations, and how to preview/publish.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/8cdcc6b0-3aa3-4193-9b90-bf19b7f5dc7a).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
