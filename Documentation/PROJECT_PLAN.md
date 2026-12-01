# PixelVault project plan

IT7744 Assessment 3 | Student 20240943 | Due 2 December 2026 at 11:59 pm New Zealand time

## Architecture

- October CMS 4.4.14 provides the backend, migrations and media management. Its Composer manifest uses Laravel 12. PHP 8.5.12 and Composer 2.11.1 are available locally.
- Use the MySQL PDO driver for the local XAMPP MariaDB 10.4.32 server. Use a dedicated `pixelvault` schema and a schema-scoped application account. Keep migrations compatible with MySQL for grading.
- Plan `plugins/pixelvault/publishing` for models, migrations, permissions, backend CRUD, validation and versioned JSON endpoints. Evaluate October's supported public-user integration before adding account tables. Use October backend accounts and permissions for administration.
- Plan `themes/pixelvault` for Twig templates, custom CSS and native JavaScript modules. Serve the frontend on the same origin as the API so session cookies and CSRF protection work through the usual web middleware.
- Use Fetch for JSON requests. For publishing, send multipart FormData using XMLHttpRequest with a short-lived session-bound upload token in the Authorization header plus the CSRF token. Derive ownership from the authenticated identity on the server. Validate decoded image content, size and dimensions before storage.
- Use separate Git repositories and ignores for the plugin and theme. Record real remote URLs only after approval. Include both source trees in the grading ZIP so it can be unpacked without private remote access.

## Delivery phases

1. Install October, configure the isolated database, migrate, start the loopback server and verify the backend login.
2. Add plugin models, migrations, owner relationships, attachment metadata and administrator CRUD.
3. Add registration, login, logout, profiles and access controls.
4. Implement JSON endpoints, upload handling and ownership checks.
5. Build the public gallery, image detail, account, dashboard, personal gallery and image forms with vanilla JavaScript.
6. Verify end-to-end publishing, immediate gallery updates, editing, deletion and administrator management.
7. Run the Node built-in test runner, PHPUnit where useful and manual acceptance checks. Record actual outcomes, including authorization and upload rejection cases.
8. Add README, test results, screenshots and rubric evidence. Export a sanitized `database.sql` and build `IT7744_A3_20240943.zip`.

## Phase 1 commands

From `C:\CMS_Project`, use these commands for a fresh installation. Composer create-project requires an empty destination. For the existing scaffold, resume from its project directory with `composer install` if needed.

```powershell
composer create-project october/october crm 4.4.14 --no-interaction --prefer-dist
Set-Location .\crm
composer check-platform-reqs
php artisan october:install --no-interaction
php artisan october:admin --default --first-name=PixelVault --last-name=Grading --email=admin@example.test --login=admin
php -S 127.0.0.1:8000 server.php
```

Before running the installer, create a fresh `pixelvault` database and a loopback-only `pixelvault_app` account with privileges scoped to that database. For the existing XAMPP server, the provisioning commands were:

```powershell
$secret = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')
@"
CREATE DATABASE pixelvault CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'pixelvault_app'@'127.0.0.1' IDENTIFIED BY '$secret';
GRANT ALL PRIVILEGES ON pixelvault.* TO 'pixelvault_app'@'127.0.0.1';
"@ | & 'C:\xampp\mysql\bin\mysql.exe' --no-defaults --protocol=TCP -h 127.0.0.1 -u root --batch
if ($LASTEXITCODE) { throw 'Database provisioning failed' }
$envPath = (Resolve-Path .env).Path
$config = [IO.File]::ReadAllText($envPath)
$settings = @{ APP_URL = 'http://127.0.0.1:8000'; DB_DATABASE = 'pixelvault'; DB_USERNAME = 'pixelvault_app'; DB_PASSWORD = $secret }
foreach ($setting in $settings.GetEnumerator()) {
  $config = $config -replace ('(?m)^' + $setting.Key + '=[^\r\n]*'), ($setting.Key + '=' + $setting.Value)
}
[IO.File]::WriteAllText($envPath,$config)
```

The installer applies the core and Tailor migrations and seeds the demo theme. Its local non-interactive mode completed without a licence. The interactive installer requests a key. Use an October account and project licence for production, updates or Marketplace access.

The administrator command prompts for the assessment password. Open `http://127.0.0.1:8000/` and `http://127.0.0.1:8000/admin`. Set up the assessment administrator through October's supported mechanism for the local grading environment. Verify the authenticated dashboard and sign out. The local server uses the Phase 2 router. Add the submitted project files to a fresh scaffold before starting it.

[October installation](https://docs.octobercms.com/4.x/setup/installation) · [October free licence](https://octobercms.com/free-license) · [Pinned Composer manifest](https://raw.githubusercontent.com/octobercms/october/v4.4.14/composer.json)

## Phase 2 implementation and local verification

PixelVault.Publishing v1.0.1 adds the image table, a foreign key to the existing backend owner model, and indexes for owner plus creation time and status plus publication time. Image records hold the title, description, filter, status and timestamps. Drafts have no publication timestamp. Private attachment metadata uses October's existing system_files table.

The backend uses October's List and Form behaviors. The image-management permission is available to super administrators and the Developer system role by default. A custom role can grant it explicitly. Backend account CRUD and the shared media library use October's Administrators and Media Manager screens. Soft-deleted owners are excluded from the owner selector. Hard deletion clears the owner link so the image can be reassigned.

Current ownership is for backend-authored records. The future public authentication phase should keep public accounts separate from privileged backend accounts and extend image ownership before frontend uploads. Filter selection currently stores metadata for the future frontend.

### Run and manually test administrator CRUD

From C:\CMS_Project\crm:

```powershell
php artisan october:migrate
php vendor/bin/phpunit plugins/pixelvault/publishing/tests
php -S 127.0.0.1:8000 server.php
```

Use server.php for Windows PHP development. It applies an asset allowlist and denies direct configuration and protected-upload requests. Stop the server with Ctrl+C.

1. Open http://127.0.0.1:8000/admin and use the local grading credentials from the brief.
2. Open **Settings → Administrators** or http://127.0.0.1:8000/admin/backend/users. Create a temporary account with a unique username and an example.test email address. Clear **Send invite** and select **Publisher**. Reopen the account, change the first name, save and confirm the edited value.
3. Open **PixelVault** or http://127.0.0.1:8000/admin/pixelvault/publishing/images. Select **New Image**, fill in a title and optional description, choose an active owner and filter, leave **Draft** selected, and upload a JPEG, PNG or WebP up to 2 MiB. Save and locate the record in the list.
4. Open the image, change the title and set **Published**. Save and verify the new title, status and publication time. Open the attached file while signed in as administrator.
5. In a separate browser session, sign in as the test Publisher. Try the direct Images URL and the protected file URL. Both should deny access.
6. In the grading administrator session, open the image and select **Delete Image**. Confirm it disappears. Delete the test account in **Administrators**. October soft-deletes the account and exposes a Restore control.
7. Open the top-level **Media** tab or http://127.0.0.1:8000/admin/media to see October's separate shared library.

[October plugin conventions](https://docs.octobercms.com/4.x/extend/system/plugins.html) · [October file upload fields](https://docs.octobercms.com/4.x/element/form/widget-fileupload.html)


## Phase 3 implementation

The PixelVault plugin supplies /account/register, /account/login and /account/profile, plus a POST sign-out route. The demo navigation links to the profile entry point, which redirects guests to sign-in. Blade renders navigation from the current server session. Native form constraints and a small JavaScript password confirmation check complement server validation.

Public members have their own table and use the Laravel session guard shipped with October CMS. The public guard is registered under its own container binding because October runs its administrator guard independently. Passwords use the framework hash service. Email is normalized and unique at the database level. Members can change their display name and bio. Email is the sign-in identifier and is read-only in the current profile form.

Account POST routes run Laravel CSRF middleware explicitly. The public guard rotates the session on sign-in, and sign-out rotates the shared session ID and CSRF token while retaining any authenticated administrator guard. Registration and login are throttled. Profile pages require a member session and update the member drawn from that session. Use HTTPS and SESSION_SECURE_COOKIE=true for a non-loopback deployment.

From C:\CMS_Project\crm, apply any pending migration with php artisan october:migrate, run php vendor/bin/phpunit plugins/pixelvault/publishing/tests, then start php -S 127.0.0.1:8000 server.php. Visit http://127.0.0.1:8000/account/register or choose PixelVault account from the demo navigation. Check registration, profile editing, sign-out, sign-in and the guest redirect to sign-in.

The current phase uses HTML form routes. The REST API, public image ownership integration and gallery views remain scheduled for their later phases.


## Phase 4 implementation

PixelVault.Publishing v1.0.3 adds a member foreign key and a gallery index. It preserves the existing backend owner link. The admin image list identifies member owners and the existing management form opens member-owned records.

### API routes

| Method and path | Behavior |
| --- | --- |
| GET /api/v1/images | Latest published images, 24 per page |
| GET /api/v1/members/{id}/images | Published images by that member |
| GET /api/v1/images/{id} | Published image details |
| GET /api/v1/images/{id}/file | Published image bytes with the validated image media type |
| GET /api/v1/me | Signed-in profile and current CSRF token |
| GET /api/v1/me/images | Signed-in member's published images and drafts |
| POST /api/v1/upload-token | Issue a five-minute upload token for the signed-in session |
| POST /api/v1/images | Validate and attach a raster upload, with published as the default status |
| PATCH or PUT /api/v1/images/{id} | Update metadata and status as the owner. PUT requires title and filter. |
| DELETE /api/v1/images/{id} | Delete an owned image and its attachment |

Lists return data and pagination metadata. Single-record responses use data. Errors use message and include field errors for validation failures. A successful deletion returns HTTP 204. Owner-only mutations return HTTP 404 for another member's image. Draft images are absent from public galleries and cannot be downloaded through the public file route. Binary file responses and HTTP 204 have no JSON envelope.

Use the session cookie from the Phase 3 login and read data.csrf_token from GET /api/v1/me. Send that value as X-CSRF-TOKEN on mutations. Request a bearer token with POST /api/v1/upload-token before publishing. Only the most recently issued token in the session is valid. Send Authorization: Bearer <token> and X-CSRF-TOKEN with multipart form fields title, filter, image, and optional description and status. Filter values are original, grayscale, sepia and contrast. JPEG, PNG and WebP are supported through the existing decoded-image validation and re-encoding pipeline. The server assigns ownership using the authenticated member ID.

The standalone browser module at plugins/pixelvault/publishing/assets/js/image-api.mjs uses Fetch for the token and XMLHttpRequest for the upload. Phase 5 will connect it to the image publishing form.

```powershell
php artisan october:migrate
php vendor/bin/phpunit plugins/pixelvault/publishing/tests
node --test plugins/pixelvault/publishing/tests/image-api.test.mjs
php -S 127.0.0.1:8000 server.php
```


## Phase 5 implementation

PixelVault now uses the active October theme at themes/pixelvault. The custom frontend runs native JavaScript modules and CSS directly in the browser. October's bundled package.json and internal dependencies are unchanged.

- Public routes are /, /gallery, /images/{id} and /members/{id}/images.
- Member routes are /my-images, /my-images/publish and /my-images/{id}/edit. The CMS route guard redirects guests to sign-in, and the API independently checks the member session and record ownership.
- Fetch reads session state, gallery data and image details. The editor validates metadata and image size and dimensions, shows a filter preview, and reuses the Phase 4 XMLHttpRequest client with bearer authorization and CSRF headers. Metadata edits and confirmed deletion use Fetch.
- Owner-only GET /api/v1/me/images/{id} and GET /api/v1/me/images/{id}/file support editing and draft previews. Personal results are sorted newest first. Public gallery endpoints still expose only published records.
- Publish and edit return to My Images with confirmation. The dashboard refreshes after deletion. Image text is rendered with textContent.

```powershell
php artisan theme:list
php vendor/bin/phpunit plugins/pixelvault/publishing/tests
node --test themes/pixelvault/tests/frontend.test.mjs plugins/pixelvault/publishing/tests/image-api.test.mjs
php -S 127.0.0.1:8000 server.php
```

The selected stack replaces Vue, Vite and Vitest for custom application code. The framework-specific marking criterion remains a gap if assessed literally.


## Login feature and Git evidence

The login feature is verified and committed in plugins/pixelvault/publishing on feature/login-page as c9762a1dced616677946bded39f0719c2ab05ea9 (feat: improve login page UI and validation). The theme has its own main branch and source baseline. See TEST_RESULTS.md for files, test results and outstanding remote evidence.

## Phase 6 integration verification

Integration passed in Chrome and Edge, with native administrator CRUD and MariaDB verified over localhost. Plugin fix 7ae1c251e53eb26f06f910dca292bd6b9d11a171 and theme fix c1a02195ca0f4afc04aa3f2470bacfc3ce4168b8 are committed on separate branches. TEST_RESULTS.md records the 18 PHPUnit tests, 10 Node tests, browser coverage, and remaining rubric requirements. Phase 7 remains pending.

## Database submission files

database.sql was verified in a fresh MariaDB schema. Extract pixelvault-demo-media.zip into the October project root to restore its 20 referenced files. See TEST_RESULTS.md for test evidence, the seeder commit, and cleanup details.


## Final delivery status

The earlier milestones above are historical. Final delivery uses Vue 3 and Sass. The final audit records 21 JavaScript tests, 18 PixelVault PHP tests, and browser acceptance in Edge and Chrome. The final SQL and media contain six demo members and 30 images (25 published and five drafts). See TEST_RESULTS.md.


## Final submission layout

The final archive is `IT7744_A3_20240943_JobanpreetSingh.zip`. It contains the complete `crm/` application, root `database.sql`, `Database/pixelvault-demo-media.zip`, and the five documents in `Documentation/`. Earlier references to a separate `Code/` payload describe the historical development or test setup, not the final archive. See `Installation_Guide.pdf` for current restoration steps.
