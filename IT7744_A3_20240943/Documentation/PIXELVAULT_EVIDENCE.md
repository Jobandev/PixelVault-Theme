# PixelVault assessment evidence

IT7744 Assessment 3 · Student 20240943

PixelVault is an October CMS photo gallery. Visitors browse published photos and photographer galleries. Members register, manage their profiles, and upload, edit, or delete their own photos. Administrators manage backend users, public members and images through the CMS.

## Implementation and verification

October CMS supplies the administration interface. The PixelVault plugin handles member accounts, image validation, ownership checks and JSON endpoints. The theme uses Vue 3 to render the galleries, Fetch to load JSON and multipart XMLHttpRequest to publish images. The upload request carries a session-issued authorization token and a CSRF token. Sass is compiled into the stylesheet shipped with the theme.

Large camera photos could exceed the upload limit. The browser now prepares an appropriately sized JPEG when needed and preserves its proportions and orientation. Edge verified preparation of a portrait photo at 934 × 1400 and a landscape photo at 1400 × 1050. Both stayed within the upload limit.

The screenshots show the member publishing “Underwater” with a Sepia filter, viewing it in an Incognito window, changing it to a draft and deleting it. A separate read-only query linked the published image “Figuring out” (image 52) to member 21 and JPEG attachment 54. The public JSON endpoint returned the image details and the image endpoint served JPEG bytes with HTTP 200. The screenshots show the live workspace. The submission SQL contains the demo dataset.

The screenshots below document the earlier workspace walkthrough. See [test results](TEST_RESULTS.md) for the fresh ZIP restore and final reruns, and the [technical documentation](PIXELVAULT_TECHNICAL.md) for the current implementation.

## Annotated screenshots

### Figure 1

PixelVault returns the member to the sign-in page and displays “You are signed out.”

![Figure 1, screenshot 1](evidence/figure-01-1.png)

### Figure 2

After signing in, the member can open their profile and edit their display name and bio.

![Figure 2, screenshot 1](evidence/figure-02-1.png)

### Figure 3

The upload form previews the reef photo titled “Underwater” with the Sepia filter and Published visibility selected.

![Figure 3, screenshot 1](evidence/figure-03-1.png)

![Figure 3, screenshot 2](evidence/figure-03-2.png)

### Figure 4

PixelVault confirms publication and shows “Underwater” in My images with a Published badge.

![Figure 4, screenshot 1](evidence/figure-04-1.png)

### Figure 5

A visitor in an Incognito window can view the published photo, description and author link.

![Figure 5, screenshot 1](evidence/figure-05-1.png)

### Figure 6

The member changes the visibility of “Underwater” to Draft. My images confirms the save and shows the Draft badge.

![Figure 6, screenshot 1](evidence/figure-06-1.png)

![Figure 6, screenshot 2](evidence/figure-06-2.png)

### Figure 7

PixelVault asks the member to confirm deletion. The dashboard then displays “Image deleted” and removes the “Underwater” card.

![Figure 7, screenshot 1](evidence/figure-07-1.png)

![Figure 7, screenshot 2](evidence/figure-07-2.png)

### Figure 8

The registration form displays its 12-character password minimum and includes a confirmation field.

![Figure 8, screenshot 1](evidence/figure-08-1.png)

### Figure 9

phpMyAdmin shows “Figuring out” as published image 52 with member ID 21.

![Figure 9, screenshot 1](evidence/figure-09-1.png)

![Figure 9, screenshot 2](evidence/figure-09-2.png)

### Figure 10

October CMS presents a separate administrator sign-in form.

![Figure 10, screenshot 1](evidence/figure-10-1.png)

### Figure 11

The October CMS dashboard shows an authenticated administrator session and the installed system build.

![Figure 11, screenshot 1](evidence/figure-11-1.png)

### Figure 12

The PixelVault CMS image list shows “Figuring out” alongside demo images and displays member ownership, status and filter.

![Figure 12, screenshot 1](evidence/figure-12-1.png)

### Figure 13

October CMS Settings shows the local administrator account, its Owners group and its Developer role. The New Administrator button opens the account creation form.

![Figure 13, screenshot 1](evidence/figure-13-1.png)

### Figure 14

The CMS edit screen for “Figuring out” shows its title, description, filter, publication status and JPEG attachment. The administrator can save changes, replace the attachment or delete the record.

![Figure 14, screenshot 1](evidence/figure-14-1.png)

### Figure 15

A read-only query against the live PixelVault database links published image 52, “Figuring out,” to member 21 and JPEG attachment 54.

![Figure 15, screenshot 1](evidence/figure-15-1.png)

### Figure 16

After the member saves a revised bio, PixelVault displays “Your profile was updated” and shows the new bio in the profile form.

![Figure 16, screenshot 1](evidence/figure-16-1.png)

### Figure 17

The restored October backend opens the Harbor Studio public member record. The form shows the editable name, email and bio, an empty replacement password field, and the deletion action. The audit confirmed that October refused deletion while Harbor Studio still owned images.

![Figure 17, member edit screen in the restored October backend](evidence/figure-17-member-admin.png)
