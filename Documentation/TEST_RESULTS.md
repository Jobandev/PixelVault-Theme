# PixelVault final test results

Audited on 2 December 2026 using PHP 8.5.12, PHPUnit 9.6.39, Composer 2.11.1, MariaDB 10.4.32, Node 26.13.0 and the October CMS 4.4.14 scaffold.

| Check | Observed result |
| --- | --- |
| Clean installation | Created a fresh Composer installation, extracted a ZIP of the final application payload, copied its Code contents, generated a local app key, imported the root SQL and unpacked the media. Composer platform checks passed. October reported nothing to migrate. |
| Database and media | 70 tables, six demo members, 25 published images and five drafts on import. All 30 attachments decoded. Ten Pexels images matched the original credited source files by image comparison, and the homepage JPEG matched its original bytes. |
| PixelVault PHP | 18 tests passed with 213 assertions. Covered account authentication and profile validation, API authorization and ownership, image file validation, and image CRUD. PHP lint passed for 36 shipped PHP files. |
| October CMS core PHP | 1,201 tests reported, with 3,983 assertions, 8 skips and zero failures. The first run exceeded PHP's 128 MiB CLI limit, so the successful rerun used `php -d memory_limit=768M vendor/bin/phpunit`. |
| JavaScript unit tests | 21 passed, including 11 new isolated view tests. The tests run the real Vue, editor and account code in jsdom with controlled HTTP and image-decoding responses. |
| Microsoft Edge 158.0.4370.45 | 4 passing test entries, including the parent, at 390 × 844. Covered public and personal Vue views, pagination and retry, sign-in and registration, saving a profile, publishing through XHR, draft visibility, deletion and rendered HTML checks. |
| Google Chrome 158.0.8127.37 | The same workflow passed all 4 test entries at 1440 × 900. The desktop run used a copy of the acceptance test with only the viewport adjusted. |
| October administrator workflow in Edge | The restored administrator signed in and created, viewed, edited and deleted a disposable public member. That member could sign in after a blank password update and again after password replacement. Short passwords and duplicate emails were rejected. A guest was redirected, an unprivileged Publisher received 403, and a member-only grant allowed member management while image management remained restricted. Missing CSRF and an unauthorized write with valid CSRF both returned 403. Deleting a member with images was refused and the record remained accessible. |
| Sass and Vue assets | `npm ci` and `npm run build` passed. CSS, Vue runtime and Vue license matched the shipped bytes. The CSS SHA-256 is `181045b491c1c3e1082a89168a7fea7a211c039bb4feae3dec4fc0406168cb21`. |

## View coverage

| View | Behavior verified |
| --- | --- |
| Home | Six-card preview, heading level, latest API request and signed-in navigation actions. |
| Latest gallery | Page-two failure retains existing cards. Retrying requests the same page, appends its results and hides pagination at the end. |
| Photographer gallery | Requests the selected member's images, shows their name and links to their gallery. |
| Personal gallery | Displays private draft links. Cancelled and failed deletions preserve the record. Successful deletion sends CSRF, refreshes results and shows the empty state. |
| Image details | Renders an escaped description and the photographer link. A 404 shows a message and leaves the photo area empty. |
| Publish | Checks preview readiness, applies reactive filter and draft selection, discards a stale preview and uploads the latest selected file with the bearer token. |
| Edit | Prefills private metadata and preview. PATCH sends validated metadata and CSRF. A validation failure lets the member retry, and a guest is redirected before private data is requested. |
| Registration | Checks UTF-8 password length and confirmation, then clears errors after correction. |
| Login | Toggles visibility and restores the form and password field after returning to the page. |
| Profile | Server-rendered form with no custom view script. PHPUnit checks access and validation. Edge and Chrome saved and re-read the profile. |
| October administration | Native backend behaviors. The dedicated Edge walkthrough verifies permission, form submission, validation and safe deletion. |

## Reproduce

The [Screenshot evidence](Development_and_Screenshot_Evidence.pdf) contains the documented walkthrough.

From the restored October root, run the commands in [the setup guide](Installation_and_User_Guide.pdf). The final browser and backend checks used disposable accounts and files. The original database and media export were preserved. The SQL SHA-256 is `c7c3b7a1fe8523fa76f9475b64f2585b5dccad7843a06aa67261edeeda12ae63` and the media ZIP SHA-256 is `d438ef324fb0f5c1f478459b1d3ae58f93ae9a58f37a08e158b0c298afa4b81e`.


## Final submission layout

The final archive is `IT7744_A3_20240943_JobanpreetSingh.zip`. It contains the complete `crm/` application, root `database.sql`, `Database/pixelvault-demo-media.zip`, and the five documents in `Documentation/`. Earlier references to a separate `Code/` payload describe the historical development or test setup, not the final archive. See `Installation_Guide.pdf` for current restoration steps.
