# Final PixelVault evidence

Captured on 2 December 2026 from the restored assessment installation and the verified GitHub branches.

| Item | What the screenshot shows |
| --- | --- |
| [01. Public gallery](evidence/final/01-public-gallery.png) | The Vue gallery displaying restored demo photographs and photographer links. |
| [02. October dashboard](evidence/final/02-administrator-dashboard.png) | The authenticated local dashboard and the separate PixelVault image and member menus. October flags local settings such as debug mode and the generic administrator login stipulated by the brief. |
| [03. Member editor](evidence/final/03-administrator-member-form.png) | The Harbor Studio demo record, editable fields and the empty replacement password field. |
| [04. MariaDB verification](evidence/final/04-database-verification.png) | Read-only SQL client output showing 70 tables, the six demo members, published and draft totals, protected attachment records and both ownership constraints. |
| [05. Image API and authentication](evidence/final/05-live-api-responses.png) | The live API returned HTTP 200 with published image metadata and HTTP 401 when a guest requested the member session endpoint. |
| [06. Final test results](evidence/final/06-test-results.png) | Excerpts from the latest PHP, JavaScript and browser test outputs. |
| [07. GitHub history](evidence/final/07-github-history.png) | The latest five commits per assessment branch from the authenticated GitHub API, with the full verified branch tips. |

The application and October dashboard images are browser screenshots. The database, API, test and GitHub captures display actual query, request and command output. The [verification transcript](evidence/final/verification-output.txt) contains the text output for the test runs, database verification and branch history.

## Assessment branch references

- Plugin `feat/backend-member-crud` at `4f5045011390690e91c9edf50fd914b72840d741`. [GitHub commit](https://github.com/Jobandev/PixelVault-Plugin/commit/4f5045011390690e91c9edf50fd914b72840d741)
- Theme `fix/vue-image-form-input` at `bee83c13487c4ae6df7f0cb4c0a8312d84a6dc5b`. [GitHub commit](https://github.com/Jobandev/PixelVault-Theme/commit/bee83c13487c4ae6df7f0cb4c0a8312d84a6dc5b)

The private GitHub repositories require access to open those links. The ZIP includes both repositories and their history for offline grading. Earlier publishing, profile and API screenshots remain available in the [development walkthrough](PIXELVAULT_EVIDENCE.md).
