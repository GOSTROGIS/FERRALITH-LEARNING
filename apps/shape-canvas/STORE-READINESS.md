# Shape Canvas: App Store and Google Play readiness

Gap analysis of the Ferralith Learning build in `site/` against the current Apple and Google
requirements, checked 17 December 2026. Status: **Ready** (done in this build), **Gap** (must be
done before submitting), **Decide** (a choice the owner makes).

## What the build already has

| Area | Status | Evidence |
| --- | --- | --- |
| Rebrand | Ready | Ferralith Learning badge, names, storage keys and file formats. Zero legacy-name hits |
| Self-contained | Ready | No network calls, no outside URLs. Fonts, three.js r170 and icons are bundled |
| Offline | Ready | Service worker precaches every file. Works with no connection after the first visit |
| Installable web app | Ready | `manifest.webmanifest`, icons 180, 192, 512, theme colour, standalone display |
| Phones and tablets | Ready | Tested at 375x667, 390x844, 844x390 and 820x1180 with touch: no sideways scroll, every control at least 44 px, one scrolling tool row, single-row header when held sideways, tap wording, no keyboard pop-up when the library opens, form text 16 px so iOS does not zoom |
| Touch gestures | Ready | Pinch zoom, pan and drag already built on pointer events |
| Core flows on a phone | Ready | Shapes drawer, tap to place, Details sheet, Menu, 3D model card (WebGL) |
| Data collected | Ready | None. Drawings stay on the device (`localStorage`). No accounts, ads or analytics |
| Encryption | Ready | No custom encryption. Answer "No" to non-exempt encryption on the App Store |

## Gaps to close

### Both stores

| # | Gap | Why it matters | Fix |
| --- | --- | --- | --- |
| 1 | **No privacy policy page.** ferralith.com has none | Google Play requires a privacy-policy link in Play Console and in the app for every app, on a public HTTPS page that is not a PDF. Apple asks for one in App Store Connect | Publish ferralith.com/privacy/ stating that Shape Canvas collects no data, then link it from the app's Menu |
| 2 | **Calculator brand names with no notice.** The app emulates the TI-30Xa, Sharp EL-531XT and HP-15C and names their makers | Apple: you cannot use another developer's brand without approval, and impersonation is a conduct violation. Third-party trademarks inside the app need a review | Get an IP opinion. At minimum add an "About" line that the names are trademarks of their owners and Ferralith is not affiliated. Keep the names out of the app name, icon, subtitle and keywords |
| 3 | **No store listing assets.** No screenshots, preview, description, keywords or support URL | Both stores need them before review | Capture phone and tablet screenshots from this build at the sizes each console asks for |
| 4 | **Icon set incomplete.** Largest icon is 512 px, the maskable icon is the same image | The App Store icon is 1024 px. Android crops adaptive and maskable icons to a circle or squircle | Export a 1024 px icon with no transparency from the brand build, and a maskable icon with the mark inside the central safe zone |
| 5 | **Not hosted at a final address** | A Trusted Web Activity loads a live HTTPS URL you own. Support and privacy links need one too | Choose the address (for example ferralith.com/apps/shape-canvas/) and publish `site/` there |
| 6 | **Age rating and audience not set** | Both stores require a rating questionnaire. Apple says an unrated app cannot be published. If Google Play's target audience includes children, the Families policy applies | Declare adult learners (trades pre-apprentices) as the audience. Answer the questionnaires: no user content sharing, no chat, no web browsing |

### Apple App Store (iOS and iPadOS)

| # | Gap | Why it matters | Fix |
| --- | --- | --- | --- |
| 7 | **No native wrapper.** There is no Xcode project | Uploads must be built with Xcode 26 or later using the iOS 26 SDK (since 28 April 2026), and target iOS 13 or later | Wrap with Capacitor (or a WKWebView shell) that bundles `site/` inside the app rather than loading the website |
| 8 | **Guideline 4.2 risk (minimum functionality)** | Apple rejects apps that are no more than a repackaged website | Bundle locally (gap 7), add native touches that a browser tab lacks: Share sheet export, Files app open and save, haptics. Make the iPad layout first-class. Shape Canvas is a real tool, which helps |
| 9 | **Saving and exporting in a native shell.** The app saves with a browser download link and opens files with a file input | Browser downloads do not save files in a native iOS web view by default | Route Save, Picture (.png) and Drawing (.svg) through a native Share or Files bridge, then test each export on a device |
| 10 | **Presenter mode uses the Fullscreen API** | Element fullscreen is limited on iPhone | In the native app, hide the status bar and use the full window instead. Test on iPhone and iPad |
| 11 | **Drawings live in web storage** | The operating system can clear a web view's storage | Mirror saved drawings to native storage (Capacitor Preferences or Filesystem) and test an update install |
| 12 | **Privacy manifest** | Since 1 May 2024, apps must declare approved reasons for the listed APIs their code and SDKs use | Include `PrivacyInfo.xcprivacy` in the Xcode project. Declare "Data Not Collected" in the App Privacy details |
| 13 | **Apple Developer Program enrollment** | Required to publish | US$99 a year. Enrolling as Ferralith Group Inc. needs a D-U-N-S Number (free) and the company shown as seller. Templated apps must be submitted by the content owner's own account |

### Google Play (Android)

| # | Gap | Why it matters | Fix |
| --- | --- | --- | --- |
| 14 | **No Android project** | Since 31 August 2026, new apps must target Android 16 (API level 36) or higher | Package as a Trusted Web Activity with Bubblewrap, or with Capacitor (shares the iOS work), targeting API 36 |
| 15 | **Digital Asset Links (Trusted Web Activity only)** | A TWA proves you own the site with `/.well-known/assetlinks.json`, matched to the signing key, including Play's app-signing key. Without it the app opens with a browser bar | Publish `assetlinks.json` at the chosen origin. GitHub Pages skips dot folders by default, so add `.well-known` to `_config.yml` `include` (or a `.nojekyll` file) |
| 16 | **Data safety form** | Every app must complete it, even one that collects nothing | Declare no data collected or shared, and link the privacy policy |
| 17 | **Play Console account** | US$25 one-time fee. Organization accounts need a D-U-N-S Number. Personal accounts created after 13 November 2023 must run a closed test with at least 12 testers opted in for 14 days in a row before production access | Register as an organization (Ferralith Group Inc.) to avoid the 12-tester rule, or line up 12 testers early |

## Decisions for the owner

1. **Wrapper:** Capacitor for both stores (one project, files bundled, native save and share) or a Trusted Web Activity for Android plus Capacitor for iOS. Recommendation: Capacitor for both.
2. **Accounts:** register both stores as Ferralith Group Inc. (needs the D-U-N-S Number) or personally.
3. **Price:** free, paid, or free with the books. In-app purchases add Apple and Google payment rules.
4. **Calculator emulators:** keep with a trademark notice after review, rename to generic models, or remove before store release.

## Sources

- Apple, Upcoming Requirements: https://developer.apple.com/support/upcoming-requirements/
- Apple, App Review Guidelines (4.2, 5.2): https://developer.apple.com/app-store/review/guidelines/
- Apple, Submitting: https://developer.apple.com/app-store/submitting/
- Apple, Set an app age rating: https://developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating
- Apple, Program enrollment: https://developer.apple.com/help/account/membership/program-enrollment
- Google Play, Target API level requirements: https://support.google.com/googleplay/android-developer/answer/11926878
- Google Play, Developer Program Policy (privacy policy, Families): https://support.google.com/googleplay/android-developer/answer/18265346
- Google Play, Data safety section: https://support.google.com/googleplay/android-developer/answer/10787469
- Google Play, Prepare your app for review: https://support.google.com/googleplay/android-developer/answer/9859455
- Google Play, Testing requirements for new personal accounts: https://support.google.com/googleplay/android-developer/answer/14151465
- Google Play, Get started with Play Console: https://support.google.com/googleplay/android-developer/answer/6112435
- Chrome, Trusted Web Activity quick start: https://developer.chrome.com/docs/android/trusted-web-activity/quick-start
