# PixelVault

**IT7744 – Assessment 3: CMS Web Application Evaluation**\
**Student:** Jobanpreet Singh\
**Student ID:** 20240943\
**Institution:** Whitecliffe

## Project overview

PixelVault is a community photography web application built using October CMS 4.4.14, PHP, MariaDB, Vue 3, Sass and JavaScript. Members can register, sign in, browse photographs, publish images asynchronously and manage their own submissions. Administrators can manage members and image records through the October CMS backend.

## Installation

1. Extract the submission ZIP.
2. Ensure PHP, Composer and MySQL/MariaDB are available.
3. Create an empty database and import the root `database.sql` file.
4. Configure the database connection in `crm/.env` using your local database settings. Use `crm/.env.example` as a reference if needed.
5. Follow the [Installation Guide](Documentation/Installation_Guide.pdf) for application configuration and demo media restoration.
6. From the `crm` directory, run:

   ```bash
   php artisan october:migrate
   php -S 127.0.0.1:8000 server.php
   ```

- Public website: http://127.0.0.1:8000
- Administration: http://127.0.0.1:8000/admin
- Local assessment administrator: `admin` / `admin`

The administrator credentials are for local assessment use only.

## Source code and Git repositories

| Component | Local directory | GitHub repository |
| --- | --- | --- |
| Plugin | `crm/plugins/pixelvault/publishing/` | [PixelVault-Plugin](https://github.com/Jobandev/PixelVault-Plugin) |
| Theme | `crm/themes/pixelvault/` | [PixelVault-Theme](https://github.com/Jobandev/PixelVault-Theme) |

Both components have separate Git histories. The submitted source code is included in the `crm` directory.

## Documentation

- [Development and Screenshot Evidence](Documentation/Development_and_Screenshot_Evidence.pdf)
- [Technical Report](Documentation/Technical_Report.pdf)
- [Installation Guide](Documentation/Installation_Guide.pdf)
- [Project Plan](Documentation/PROJECT_PLAN.md)
- [Test Results](Documentation/TEST_RESULTS.md)

## Database and demo content

The root `database.sql` contains the October CMS database schema and PixelVault demonstration records, including six members, 25 published images and five drafts. The demo media archive is located at `Database/pixelvault-demo-media.zip`.

## Testing

The documented assessment test results include 18 PixelVault PHP tests and 21 JavaScript unit tests, as well as browser acceptance testing. See [Test Results](Documentation/TEST_RESULTS.md) for the recorded outcomes and testing details.
