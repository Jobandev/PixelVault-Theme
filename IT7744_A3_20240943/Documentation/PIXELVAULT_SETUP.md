# PixelVault setup and assessment walkthrough

IT7744 Assessment 3 · Student 20240943

## Run an existing installation

Start MySQL in the XAMPP Control Panel. Open PowerShell in the October project root (the directory containing `artisan`) and leave this terminal open while you use the app.

```powershell
cd C:\CMS_Project\crm
php -S 127.0.0.1:8000 server.php
```

Open [PixelVault](http://127.0.0.1:8000/) or the [CMS admin](http://127.0.0.1:8000/admin). Press Ctrl+C to stop PHP. The existing workspace uses its own configured login and database.

## Restore the assessment ZIP on a clean machine

1. Install PHP, Composer, and MySQL or MariaDB. On Windows you can start the database through XAMPP. The project manifest requires PHP 8.2 or later within the 8.x series. This project was tested with PHP 8.5.12. Enable PDO MySQL and GD for database access and image processing, and PDO SQLite for the isolated PHP tests. Run `composer check-platform-reqs` inside the installed project to check the remaining requirements. Use Node.js 26 with npm to reproduce the JavaScript unit and browser tests.
2. Extract the submission to a folder beside the new installation. Run the following from their parent directory. The second command copies the PixelVault files over the October scaffold. Adjust the extracted submission folder name if needed.

   ```powershell
   composer create-project october/october pixelvault-grading 4.4.14 --no-interaction --prefer-dist
   Get-ChildItem -LiteralPath .\IT7744_A3_20240943\Code -Force |
       Copy-Item -Destination .\pixelvault-grading -Recurse -Force
   Set-Location .\pixelvault-grading
   Expand-Archive -LiteralPath ..\IT7744_A3_20240943\Database\pixelvault-demo-media.zip -DestinationPath . -Force
   Copy-Item .env.example .env -Force
   php artisan key:generate
   ```

3. Create an empty database named `pixelvault_grading` using phpMyAdmin or your database client. Import `database.sql` from the extracted submission into that database. Point `.env` at it with the credentials for your local database account. The database login and the browser admin login are separate.

   ```dotenv
   APP_URL=http://127.0.0.1:8000
   ACTIVE_THEME=pixelvault
   BACKEND_URI=/admin
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=pixelvault_grading
   DB_USERNAME=your_local_database_user
   DB_PASSWORD=your_local_database_password
   ```

4. Run `php artisan october:migrate` to check for pending migrations. The supplied SQL already contains the October schema, PixelVault tables, and a grader account, so this restore path does not need `october:install`. From inside the restored installation, run `php -S 127.0.0.1:8000 server.php`. The restored local admin login is `admin` / `admin`, as specified in the brief. Create a separate public member through the registration page. The restore includes 25 published images, including 10 Pexels photographs, and 5 drafts. The media archive supplies the 30 image files referenced by the SQL. See `Documentation/PHOTO_CREDITS.txt` for photo sources.
5. If the page reports a database connection error, check that MySQL is running and that the host, port, schema name, and credentials match `.env`. If demo image URLs fail, check that the media archive was expanded into the October root and that the files are under `storage/app/uploads/protected`. The browser uses the shipped CSS and JavaScript directly.

## How the application works

| Location | Responsibility |
| --- | --- |
| `plugins/pixelvault/publishing` | Backend permissions, public member accounts, models, migrations, JSON API, file validation, and upload authorization. |
| `themes/pixelvault` | October templates, Vue gallery and session state, publish and edit forms, Sass and compiled CSS, and browser tests. |
| `database.sql` and `Database/pixelvault-demo-media.zip` | Demo data and its matching protected image files. |
| `ASSESSMENT_CHECKLIST.md` | Final criterion mapping, source versions and known gaps. See TEST_RESULTS.md for the audit results. |

October handles administrator authentication and CMS user management. The plugin keeps public members separate and checks authorization in server-side code. Vue renders the latest, public, photographer, and personal galleries and holds the browser's session state. Fetch loads the JSON. Publishing uses a multipart XMLHttpRequest with a session-issued Authorization header and a CSRF token. The server validates and re-encodes the image, derives ownership from the signed-in account, and keeps drafts accessible through owner-only endpoints.

The submission includes the Vue runtime and compiled stylesheet. To rebuild either asset after editing the theme, run these commands from the October project root.

```powershell
npm.cmd --prefix themes/pixelvault ci
npm.cmd --prefix themes/pixelvault run build
```

## Verify the app and gather evidence

```powershell
php vendor/bin/phpunit plugins/pixelvault/publishing/tests
npm.cmd --prefix themes/pixelvault ci
npm.cmd --prefix themes/pixelvault test
node --test plugins/pixelvault/publishing/tests/image-api.test.mjs
```

The isolated view tests use jsdom and load the real plugin's account and upload scripts from the restored October project. To run the automated browser walkthrough, start the app on localhost with the demo dataset and a disposable test database. The suite creates a temporary member and deletes its test upload through the app. The test member remains in the database. Microsoft Edge is the default browser. Set `PIXELVAULT_BROWSER_PATH` to use a different installed Chromium browser.

```powershell
$env:PIXELVAULT_TEST_WRITE = '1'
npm.cmd --prefix themes/pixelvault run test:browser
Remove-Item Env:PIXELVAULT_TEST_WRITE
```

1. In the public site, register with a disposable email, check duplicate-email and incorrect-password feedback, edit your profile, sign out, and sign back in. Verify that a signed-out visitor is redirected when opening `/my-images`.
2. In **My Images**, submit an invalid file and check the message. Publish a JPEG, PNG, or WebP with a title, description, and filter. Try a large portrait or landscape photo. The browser prepares large files as JPEGs before upload while preserving their aspect ratio. Check the result in My Images, the latest gallery, and the member gallery. In browser DevTools, confirm the publish request is XHR and returns HTTP 201. Redact token values.
3. Edit the image and save it as a draft. Confirm it disappears from the public gallery and remains visible from your dashboard. Delete the disposable image and confirm it disappears from My Images.
4. In the CMS admin, open **PixelVault Members** to create, view, edit and delete a disposable public member. Check that deletion is refused for a demo member with images. Open **PixelVault** for image management.
5. Repeat the main flows in a desktop and a narrow browser viewport. Record browser versions, actual outcomes, and any issues you reproduced. Capture annotated screenshots for admin management, account feedback, publishing, JSON requests, layout, tests, and both Git repositories. Keep passwords, session cookies, CSRF tokens, and upload tokens out of the screenshots.
See [the final checklist](ASSESSMENT_CHECKLIST.md), [technical documentation](PIXELVAULT_TECHNICAL.md) and [test results](TEST_RESULTS.md) for the audit.
