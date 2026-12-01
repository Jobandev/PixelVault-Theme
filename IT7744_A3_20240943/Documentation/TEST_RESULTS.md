# PixelVault final test results

Audited on 2 December 2026 using PHP 8.5.12, PHPUnit 9.6.39, Composer 2.11.1, MariaDB 10.4.32, Node 26.13.0 and the October CMS 4.4.14 scaffold.

| Check | Observed result |
| --- | --- |
| Clean installation | Created a fresh Composer installation, extracted a ZIP of the final application payload, copied its Code contents, generated a local app key, imported the root SQL and unpacked the media. Composer platform checks passed. October reported nothing to migrate. |
| Database and media | 70 tables, six demo members, 25 published images and five drafts on import. All 30 attachments decoded. Ten Pexels images matched the original credited source files by image comparison, and the homepage JPEG matched its original bytes. |
| PixelVault PHP | 18 tests passed with 213 assertions. Covered account authentication and profile validation, API authorization and ownership, image file validation, and image CRUD. PHP lint passed for 36 shipped PHP files. |
| October CMS core PHP | 1,201 tests reported, with 3,983 assertions, 8 skips and zero failures. The first run exceeded PHP's 128 MiB CLI limit, so the successful rerun used `php -d memory_limit=768M vendor/bin/phpunit`. |
| JavaScript unit tests | 10 passed, covering gallery and image URLs, JSON and pagination, session state, metadata and file validation, errors, update/delete requests, and multipart XHR headers. Syntax checks passed for all 11 tracked JavaScript modules and scripts. |
| Microsoft Edge 158.0.4370.45 | 4 passing test entries, including the parent, at 390 × 844. Covered public and personal Vue views, pagination and retry, sign-in and registration, publishing through XHR, draft visibility, deletion and rendered HTML checks. |
| Google Chrome 158.0.8127.37 | The same workflow passed all 4 test entries at 1440 × 900. The desktop run used a copy of the acceptance test with only the viewport adjusted. |
| October administrator workflow in Edge | The restored administrator signed in and created, viewed, edited and deleted a disposable public member. That member could sign in after a blank password update and again after password replacement. Short passwords and duplicate emails were rejected. A guest was redirected, an unprivileged Publisher received 403, and a member-only grant allowed member management while image management remained restricted. Missing CSRF and an unauthorized write with valid CSRF both returned 403. Deleting a member with images was refused and the record remained accessible. |
| Sass and Vue assets | `npm ci` and `npm run build` passed. CSS, Vue runtime and Vue license matched the shipped bytes. The CSS SHA-256 is `181045b491c1c3e1082a89168a7fea7a211c039bb4feae3dec4fc0406168cb21`. |

## Reproduce

From the restored October root, run the commands in [the setup guide](PIXELVAULT_SETUP.md). The final browser and backend checks used disposable accounts and files. The original database and media export were preserved. The SQL SHA-256 is `c7c3b7a1fe8523fa76f9475b64f2585b5dccad7843a06aa67261edeeda12ae63` and the media ZIP SHA-256 is `d438ef324fb0f5c1f478459b1d3ae58f93ae9a58f37a08e158b0c298afa4b81e`.
