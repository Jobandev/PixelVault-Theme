# PixelVault technical documentation

IT7744 Assessment 3 · Student 20240943

## Introduction and objectives

PixelVault is a community photography CMS. It gives visitors a public gallery, members a way to publish and manage their own photographs, and administrators a secure interface for managing records. The assessment demonstrates an October CMS plugin and theme, a JSON image API, asynchronous uploads, and repeatable verification on a restored installation.

| User | Functional requirements |
| --- | --- |
| Visitor | Browse the latest images, a photographer's gallery, and individual published images. |
| Member | Register, sign in and out, edit a profile, preview and publish an image, keep drafts, and edit or delete owned images. |
| Administrator | Sign in to October, search and manage public member accounts, and manage image records and their media. |
| Application | Validate form input on the client and server, protect requests and drafts, return JSON for gallery and publishing operations, and restore the demo data with its attachments. |

## Architecture and data

![System architecture showing the browsers, October CMS theme and backend, publishing plugin, MariaDB and protected storage](diagrams/system-architecture.png)

[Editable Mermaid architecture source](diagrams/system-architecture.mmd)

October CMS supplies routing, the admin panel, sessions, model behaviors and attachment storage. The PixelVault publishing plugin owns accounts, authorization, image models, REST actions and validation. The separate PixelVault theme owns Twig layouts and pages, Vue galleries and form state, browser modules and Sass. Account pages are Blade views served by the plugin.

![Entity relationship diagram showing member and administrator ownership and the polymorphic file attachment](diagrams/database-er.png)

[Editable Mermaid database source](diagrams/database-er.mmd)

The supplied database restores 70 tables. PixelVault uses two custom tables, `pixelvault_publishing_members` and `pixelvault_publishing_images`. A public member can own many images through `member_id`. An image created by a backend user can reference `backend_users.id` through `owner_id`. The model validates the applicable owner. The owner's image has one protected October attachment in `system_files`, identified by its polymorphic attachment type, ID and field. Image deletion uses October's attachment lifecycle. The foreign key on `member_id` restricts deletion while images reference a member. The application checks for references and explains how to proceed before attempting the deletion. It preserves both published and draft images.

The ER diagram shows the application tables and their relevant October tables. Both ownership references are nullable at database level, and the image model validates ownership when an image is saved. The backend owner foreign key sets `owner_id` to null on physical deletion. The attachment relation is polymorphic, with the image's file constrained by the October model relation.

## Account and administration

Public registration, sign-in, profile updates and sign-out use session-backed forms under `/account`. Public users authenticate through the `pixelvault` guard. The administrator signs in through October's separate backend. The **PixelVault Members** area uses October ListController and FormController behaviors for search, creation, viewing, editing and deletion. It requires `pixelvault.publishing.manage_members`. The Developer role has that permission by default, and administrators can grant it explicitly to another backend user. Image management has its own permission.

Public email addresses are normalized, validated and protected by a unique database constraint. Member passwords are hashed with the framework's hash service. The backend password field starts empty on edit. Leaving it empty preserves the existing hash. New passwords need at least 12 characters and fit within 72 bytes. The public account forms and API writes use CSRF protection, and login and registration requests are rate-limited.

Registration validates the password confirmation and signs the new member in. Login verifies the stored hash. The profile page presents a Blade form for the account's own display name and bio. The member session gates My Images and the editor pages. Sign-out rotates the shared session while retaining the independent backend guard.

## Asynchronous publishing and Vue

1. The editor checks file format and metadata, prepares the preview and resizes large images where needed.
2. The signed-in browser requests a short-lived upload token. The client submits the image and its metadata as multipart form data using XMLHttpRequest with the bearer token and CSRF header.
3. The server verifies both tokens, validates the decoded file and assigns ownership from the member session. It saves the metadata and protected attachment and returns HTTP 201.
4. The browser opens My Images and displays the new record. Members can change its metadata or visibility with PATCH and delete it with DELETE.

Vue renders the home, latest, photographer and personal gallery cards, and manages loading, retry and pagination. Reactive session state updates navigation after the member request completes. The editor uses Vue state for its filter preview and publish or draft action. Native browser APIs handle file selection, preview decoding, multipart submission and navigation.

## REST API

Image endpoints use the `/api/v1` prefix. Image metadata responses contain `data`, and gallery responses include pagination. File endpoints serve image bytes. The original rubric calls for JSON gallery requests and asynchronous publishing. It separately calls for secure account forms and administrator CRUD in the CMS.

| Method and path | Access and result |
| --- | --- |
| GET `/images`, `/members/{member}/images` | Public latest and photographer galleries |
| GET `/images/{image}`, `/images/{image}/file` | Published metadata and protected image delivery |
| GET `/me`, `/me/images`, `/me/images/{image}`, `/me/images/{image}/file` | Signed-in session and the member's own images, including drafts |
| POST `/upload-token` | Signed-in member receives a token valid for 300 seconds, bound to the member and session |
| POST `/images` | Multipart XMLHttpRequest with bearer token and CSRF header. Returns 201 and a resource location |
| PUT/PATCH `/images/{image}` | Owner updates metadata and visibility. Returns 200 |
| DELETE `/images/{image}` | Owner deletes the record and its attachment. Returns 204 |

Fetch reads galleries and sends edits and deletions. The server derives image ownership from the session and scopes private queries by owner. Private or missing resources return 404 where appropriate. Other verified error paths include 401 for a missing member session, 403 for an invalid upload token, 419 for CSRF rejection and 422 for invalid input.

## Validation and coding conventions

Client controls check required fields and input lengths. Vue applies the selected preview filter and updates publish or draft feedback. The shared JavaScript modules validate metadata and prepare the image before upload. The server verifies JPEG, PNG or WebP content, extension and MIME type, with limits of 2 MiB, 4,096 pixels per side and 12 megapixels. GD decodes and re-encodes the submitted file. The application uses Eloquent queries and escaped output in views. The browser inserts dynamic text through Vue or DOM text properties.

PHP uses namespaces, small controllers and October model and form conventions. JavaScript uses ES modules with focused responsibilities. Galleries use semantic HTML, labeled controls and keyboard navigation. Theme Sass builds into the existing CSS, and the lockfile pins the build dependencies.

## Development and verification

- Oversized camera images were addressed in the browser's image preparation path. It preserves aspect ratio and orientation, rejects failed decodes and ignores stale preview results when the selected file changes.
- Backend permission testing exposed October's default behavior for a permission without a role. The fix associates member management with the Developer role and retains grants for selected operators.
- Member deletion protects images and attachments. The application produces a clear refusal, and MariaDB enforces the same ownership constraint if a concurrent request creates an image.
- The audit restored the SQL and companion media into an isolated MariaDB instance. Unit, browser and restore results are in [TEST_RESULTS.md](TEST_RESULTS.md). Earlier annotated screenshots are in [PIXELVAULT_EVIDENCE.md](PIXELVAULT_EVIDENCE.md).

## Version control

The plugin and theme have separate Git histories and private GitHub remotes whose default branches are `main`. The assessment versions are on the branches linked below. The [assessment checklist](ASSESSMENT_CHECKLIST.md) records the exact ZIP commits and the [evidence index](FINAL_EVIDENCE.md) records the verified remote history.

- [Plugin assessment branch and commit history](https://github.com/Jobandev/PixelVault-Plugin/commits/feat/backend-member-crud/)
- [Theme assessment branch and commit history](https://github.com/Jobandev/PixelVault-Theme/commits/fix/vue-image-form-input/)

## Limitations and conclusion

The installation was verified locally with MariaDB and Chromium-based browsers. The project uses one October CMS instance and protected local image storage. Image editing supports metadata and visibility. Replacing an image file in the member editor requires a new upload. The unit suite covers each custom JavaScript view and mocks network and image-decoding boundaries. The browser suite exercises those boundaries on the restored application.

The delivered package demonstrates administrator and member workflows, image publishing and protected storage with the original schema and dataset. The tests and evidence document the observed behavior and provide repeatable steps for grading.

## References and photo credits

- Course source for the requirements and marking criteria. *IT7744 Assessment 3: CMS Web Application Evaluation*, course brief and rubric.
- October backend implementation. [Form Controller](https://docs.octobercms.com/4.x/extend/forms/form-controller.html), [List Controller](https://docs.octobercms.com/4.x/extend/lists/list-controller.html)
- Vue state and form behavior. [Vue reactivity fundamentals](https://vuejs.org/guide/essentials/reactivity-fundamentals.html)
- Unit and browser verification. [Node test runner](https://nodejs.org/api/test.html), [Playwright screenshots](https://playwright.dev/docs/screenshots)
- Demo photo sources and licence. [Photo credits](PHOTO_CREDITS.txt), [Pexels licence](https://www.pexels.com/license/)
