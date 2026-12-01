# IT7744 Assessment 3 final checklist

Student 20240943 · 2 December 2026

The original **Assessment 3: CMS Web Application Evaluation** brief was read from the saved course text. Its submission section requires `IT7744_A3_20240943.zip`, a project-root `database.sql`, all necessary source and documentation, and the specified local administrator account.

| Criterion | Marks | Evidence and final status |
| --- | ---: | --- |
| 1. Administrator CMS | 10 | October backend image and user management plus PixelVault public-member CRUD. The audit exercised restored administrator login, member creation, editing, deletion, role restrictions, and deletion refusal for a member with images. |
| 2. Registration and login | 10 | PHPUnit and browser acceptance covered registration, login, logout and authenticated profile access. PHPUnit checked feedback, password validation, profile update, uniqueness and session restrictions. |
| 3. Publishing | 15 | Browser created a photo with title, description and filter, verified the 201 response and personal gallery, edited it to a draft and deleted it. Node verified multipart XHR, bearer authorization and CSRF headers. |
| 4. JavaScript framework and REST API | 15 | Vue handles the latest, personal and photographer galleries, reactive account state and image form selections. The original wording lists gallery JSON requests and XHR publishing. Dedicated JSON routes for account forms or administrator CRUD are outside the explicit requirements. |
| 5. Validation and sanitization | 10 | PHPUnit covered ownership, upload checks, account validation and API security. Browser checks covered short passwords, duplicate email and protected backend access. The application checks writes on the server. |
| 6. Coding standards | 25 | Plugin PHP lint, JavaScript syntax checks, rendered HTML checks and a byte-identical Sass rebuild. See the technical documentation for the source organization and decisions. |
| 7. Version control | 5 | Separate plugin and theme histories with verified private GitHub remotes. Both approved assessment branches were pushed and their remote SHA matched the packaged checkout. See the branch inventory below. |
| 8. JavaScript testing | 10 | All 21 Node tests passed. Isolated tests cover behaviors on all seven theme views and the registration and login scripts. Browser acceptance additionally verifies the server-rendered profile, and PHPUnit verifies profile access and validation. See the view matrix in [TEST_RESULTS.md](TEST_RESULTS.md). |

The ZIP contains the plugin and theme source, both Git histories, the SQL export at its root, the matching media, setup instructions, annotated evidence, and photo credits. The separate assessment portal declaration and upload remain the student's submission steps.

See [TEST_RESULTS.md](TEST_RESULTS.md) for the audit results, [FINAL_EVIDENCE.md](FINAL_EVIDENCE.md) for screenshots and [PIXELVAULT_TECHNICAL.md](PIXELVAULT_TECHNICAL.md) for architecture, security and API details.

## Source reconciliation

The starting submission plugin matched `768003c2722601e5117a46d83b28a368dc7bd5ed`. The starting theme matched `a1d6aa58135c2d5db179a3d184eb2344ed43814e`. GitHub authenticated read access, repository privacy and default branches were checked with GitHub CLI. Each reported origin branch was fetched and matched to its local tip. `Included` below means the tip is reachable from the source checked out in the ZIP. Local-only branches are preserved in both packaged repositories.


### Plugin

Checked-out branch `feat/backend-member-crud` at `4f5045011390690e91c9edf50fd914b72840d741`.

| Local branch | Commit | GitHub tip | Included |
| --- | --- | --- | --- |
| feat/account-navbar | 23efd8cd3e0d6250f3e69524899a923ae3051246 | Local only | Yes |
| feat/backend-member-crud | 4f5045011390690e91c9edf50fd914b72840d741 | Matches | Yes |
| feat/capsule-account-navbar | 65fae0ad5731e59a2b724424abbcd91464811cdf | Local only | Yes |
| feat/charcoal-account-background | 7db51ed73514def812cc5ed0f2bf5815653f8922 | Local only | Yes |
| feat/demo-database-seeder | 3efcc4443a974e688b18fe36dc06eea7f0e9e85b | Local only | Yes |
| feat/green-account-palette | cfc68db887c0bdf83af14776a54d63790c79f732 | Local only | Yes |
| feat/light-green-accounts | 20814db93aec59e0d8142a2535e07c22968ef183 | Local only | Yes |
| feat/lime-dark-accounts | c7449a0468c3335b7aac0ca3f10b046f2593f968 | Local only | Yes |
| feat/red-account-palette | 1db657f45ed07ffe2503533ea8ebd54340e9fc5d | Local only | Yes |
| feature/login-page | c9762a1dced616677946bded39f0719c2ab05ea9 | Matches | Yes |
| fix/account-validation-feedback | 7ae1c251e53eb26f06f910dca292bd6b9d11a171 | Matches | Yes |
| fix/registration-password-minimum | 628cde1f062cc2a2f6c88c2bd973b8b60d3857a3 | Local only | Yes |
| fix/restore-light-account-background | 3e13fe0d7b12e6451c877f01695f55539c80dd60 | Local only | Yes |
| fix/twelve-character-registration | 768003c2722601e5117a46d83b28a368dc7bd5ed | Local only | Yes |
| main | 04795e8d740e0c9f325cfc26c6959ed326e47940 | Matches | Yes |

### Theme

Checked-out branch `fix/vue-image-form-input` at `bee83c13487c4ae6df7f0cb4c0a8312d84a6dc5b`.

| Local branch | Commit | GitHub tip | Included |
| --- | --- | --- | --- |
| docs/explain-frontend-decisions | a1d6aa58135c2d5db179a3d184eb2344ed43814e | Local only | Yes |
| feat/capsule-navbar | fe6ebaa05285e9b8039e8df15c11d2d7beb4e788 | Local only | Yes |
| feat/charcoal-background | 12d14d21efc3a528732c4c42c4197296170b088d | Local only | Yes |
| feat/gallery-navbar | 9f79988181d076f0ddffe8a2b9a4d52eb8107c8d | Local only | Yes |
| feat/grazing-photo-hero | 698ef900e21787381c427ef37e65dbb3dc0b2f8e | Local only | Yes |
| feat/green-palette | 596721ac063c1648530ba1b5d8f01c8d5f7d4274 | Local only | Yes |
| feat/light-green-theme | 19e93dfb4cbf1214d399d0c69bf587252bc500c8 | Local only | Yes |
| feat/lime-dark-theme | c2c09d4efdf14f827d474a3ac4cd90a95015ca87 | Local only | Yes |
| feat/member-gallery-navigation | 676d2e8788900bef622ea4de9aa6f5f3c0eaeccd | Local only | Yes |
| feat/photographer-links | e9bfee5167b289bd9524fdebfa699a23bf5caeb3 | Local only | Yes |
| feat/prepare-large-uploads | 111632a7f0abdc63afb27cf33cc32a357eab2cb1 | Local only | Yes |
| feat/red-palette-footer | 3e0718e479168c0d9b9761ad133c2ff596d32a80 | Local only | Yes |
| feat/reef-hero-photo | 3509d9c3de447506a27a451041ad8a6192116ae0 | Local only | Yes |
| feat/rounded-photos | 3a1958dd2c986619ff3b949b35a59102e6436ce7 | Local only | Yes |
| feat/upload-navbar-link | 4d5a18fbbc25cb8e8a475dc4ffa5d45f7cf02cfe | Local only | Yes |
| feat/vue-gallery-and-sass | e269a0120b999d7fde9e5a3822697972b235f495 | Local only | Yes |
| fix/keyboard-navigation | c1a02195ca0f4afc04aa3f2470bacfc3ce4168b8 | Matches | Yes |
| fix/restore-light-background | 38bf46cc5ae7bf88bc290ef6bbf02eed1368fa07 | Local only | Yes |
| fix/vue-image-form-input | bee83c13487c4ae6df7f0cb4c0a8312d84a6dc5b | Matches | Yes |
| main | 852f902274f693143a7f5b30c63a035fc130d5b7 | Matches | Yes |
