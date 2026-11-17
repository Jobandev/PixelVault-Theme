# IT7744 image gallery CMS

## Local development setup

The rubric refers to October CMS. Keep its local installation in `cms/`, which the application repository ignores. The two custom source repositories belong inside the installation at `cms/plugins/<author>/gallery/` and `cms/themes/gallery/`.

The XAMPP installation has PHP 8.2 and MariaDB 10.4. Composer 2 is available. The default Composer command currently selects a separate PHP installation, so check that Composer and XAMPP both load the extensions required by the selected October CMS release.

```powershell
composer --version
& C:\xampp\php\php.exe --ini
& C:\xampp\php\php.exe -m
```

For October CMS 4, enable `gd` and `zip` in the loaded XAMPP `php.ini` and restart Apache if it serves the application. Both extensions can be checked without editing the configuration.

```powershell
& C:\xampp\php\php.exe -d extension=gd -d extension=zip -m
```

Use the [October CMS installation guide](https://docs.octobercms.com/4.x/setup/installation.html) to install the CMS and set up a dedicated local database. Check your course materials for the expected October CMS version before installing. Keep installation credentials and local configuration out of Git.

## Build order

1. Build the responsive gallery shell and navigation for Explore, My Images, and Publish.
2. Add registration, sign-in, sign-out, account editing, and admin access checks.
3. Add the image API and upload flow with per-user authorization, ownership checks, CSRF protection, and validation.
4. Connect the gallery to the latest images, the signed-in user's images, and other users' images. Verify edit, delete, and error feedback.
5. Run JavaScript unit and acceptance tests. Record the browsers and viewport sizes tested and capture annotated screenshots of the implemented features.
6. Export the assignment database as `database.sql` with the required grading account in the local submission copy. Assemble `IT7744_A3_YourStudentNumber.zip` with the source and supporting documentation.

Commit each verified task in the repository that contains the changes. The rubric calls for separate GitHub remotes for the plugin and theme.
