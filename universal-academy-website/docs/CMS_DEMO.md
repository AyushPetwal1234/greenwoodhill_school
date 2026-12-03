# Staff admin (CMS) demo

A focused custom admin at `/admin` where school staff manage the website without a developer.
It stands in for Payload CMS, which can replace it later: this demo runs on Cloudflare Workers + D1 with no R2 bucket,
so uploaded files are kept in D1 in 1 MB chunks. The collections in `src/lib/cms/` map one to one onto Payload collections.

## Sign in

| | |
|---|---|
| Address | `/admin` (http://127.0.0.1:3100/admin locally) |
| Username | `admin` (one staff account, shown as Mrs Kavita Joshi, Office Administrator, a made-up person) |
| Password (local only) | `Q2Kkx3c82AobTP` |

On Cloudflare the local demo password does **not** work. The password is the Worker secret `ADMIN_PASSWORD`
(see CLOUDFLARE.md). If it is not set, nobody can sign in there.

## What staff can do

| Section | What it does |
|---|---|
| Documents | Upload PDF, JPG, PNG, XLSX, DOCX (8 MB max, checked by file contents). Rename, hide, replace, delete, copy the public link |
| Mandatory disclosure | Mandatory public disclosure rows A to E: edit a value, attach a document, mark confirmed. Completeness meter and missing list |
| Notices, Events | Create, edit, delete, draft, schedule, expire. Expired items leave the site by themselves |
| This week | Day-by-day story: title, caption, photo from the school library or an upload |
| Student Voices | Moderation queue: edit, approve, feature, editor's pick, send back. Publishing awards house points |
| Enquiries | Form submissions with status, notes and CSV export (`/submissions` still works) |
| Settings | Timings, phone, WhatsApp, student-teacher ratio and the other school facts, each with a "confirmed" switch. "Reset demo data" |
| Activity | Who changed what and when |

## Where the site reads CMS content

Concepts D and E: disclosure table and downloads, notices, events rail, this week stories, Student Voices feed,
house scoreboard, credential strip. Pages that read the CMS are dynamic. Before any edit the site shows the original content.

## Student side

Student portal (concepts A, B, C; D and E link there) has "Write for Student Voices" in the top nav.
A post needs 80 words or more and arrives as pending. The author is always the signed-in student (first name and class only).
A teacher-editor must tick "Parent consent on file" before it can be published.

## Rules built in

- No surname field, no photo of a child. Consent required before publishing.
- Points: publish +10, feature +5, editor's pick +5, at most 3 posts a month per child.
- Every write needs the admin session and a same-origin request. Uploads: 20 per 10 minutes. Sign-in: 6 tries per 10 minutes.
- Text is stored as plain text and never rendered as HTML.

## Where data lives

Locally under `data/cms/` (git-ignored; delete the folder to reset). On Cloudflare in the D1 table `docs` with names
starting `cms/`. File bytes are `cms/f/<id>/<version>/<n>`. Reset: Settings, "Reset demo data".
