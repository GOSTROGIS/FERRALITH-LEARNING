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

## Progress, 17 December 2026 (evening)

| # | Gap | Now |
| --- | --- | --- |
| 3 | Store listing assets | **Screenshots ready** in `store/screenshots/`: iPhone 6.9 inch (1320x2868), iPad 13 inch (2064x2752) and Android phone (1080x1920), three each. A 94-second demonstration video is in `store/shape-canvas-demo.mp4` (1920x1080). Apple's App Preview must run 15 to 30 seconds, so cut a short preview from it before using it there. Description, keywords and support URL are still to write |
| 4 | Icon set | **Ready.** 1024 px icon with no transparency, Android adaptive icon (mark inside the safe zone on basalt), maskable web icon, splash screens for both stores, all generated from the ferralith.com brand files |
| 7 | Native wrapper | **Ready.** Capacitor 9 project in `native/` with `android/` and `ios/` (Swift Package Manager, iOS 16 and later, iPhone and iPad). The app files are bundled inside the app |
| 8 | Guideline 4.2 risk | **Reduced.** Files are bundled, saving goes through the system share sheet, presenter mode hides the status bar. Haptics and a first-class iPad layout review remain |
| 9 | Saving and exporting in a native shell | **Ready, tested in a browser with stand-in plugins.** `src/native-bridge.js` turns every save and export (drawing, PNG picture, SVG, PDF, selection) into a file in the app cache and opens the share sheet. Test each export on a real iPhone and Android phone before submitting |
| 10 | Presenter mode | **Ready.** The status bar hides while presenting. Escape now also leaves presenter mode when the Present button has focus |
| 11 | Drawings in web storage | **Ready.** Every change is mirrored to `storage-backup.json` in the app's data folder and restored if web storage comes back empty (tested) |
| 12 | Privacy manifest | **Ready.** `ios/App/App/PrivacyInfo.xcprivacy`: no tracking, no data collected, file timestamps read only inside the app container (C617.1). `ITSAppUsesNonExemptEncryption` is set to false in Info.plist |
| 14 | Android project | **Ready and built.** Targets API 37 (above Play's API 36 minimum), minimum Android 8 (API 26). A debug APK and an unsigned release bundle (.aab) both build. Only permission: internet |

Still open: gaps 1 (privacy policy page), 2 (calculator trademarks), 5 (final web address), 6 (age rating), 13 and 17 (store accounts), 15 (not needed with Capacitor) and 16 (data safety form, to fill in Play Console).

The app ID is `com.ferralith.shapecanvas` on both stores. It cannot be changed after the first upload, so confirm it before then.

### Building the store apps

1. Build the web app: `sh apps/shape-canvas/build.sh <legacy shape-canvas folder> <three.js r170 package>`. This also writes the icons and the store image sources in `native/assets/`.
2. In `apps/shape-canvas/native/` (Node 24 or later): `npm install`, then `npm run sync` (copies the web build into `www/` without the service worker, adds the native bridge, then runs `cap sync`). Run `npm run assets` after the brand icons change.
3. Android: open `native/android` in Android Studio, or run `./gradlew bundleRelease`. Signing needs an upload key that you create and keep: Build > Generate Signed App Bundle in Android Studio, then enrol in Play App Signing when you upload.
4. iOS: on a Mac with Xcode 26 or later, open `native/ios/App/App.xcodeproj`, choose the Ferralith Group Inc. team under Signing and Capabilities, then Product > Archive and upload to App Store Connect.

## Progress, 18 December 2026

| # | Gap | Now |
| --- | --- | --- |
| 2 | Calculator brand names | **Reduced, waiting for the owner's OK on the names.** The three calculators are now the Ferralith S-30, Ferralith S-50 and Ferralith R-15 RPN, with Ferralith as the maker, in the app, the help panel, the website demonstration, the screenshots and both videos. The key layouts still follow the original models, so the IP review in gap 2 still applies before store release |
| 3 | Store listing assets | **Updated.** All nine screenshots in `store/screenshots/` were taken again from this build. The calculator shots show the Ferralith S-30. `store/shape-canvas-demo.mp4` was recorded again (92 seconds, 1920x1080) and names the Ferralith S-30. A new `store/shape-canvas-demo-loop.mp4` (1920x1080) is the watch-only demonstration from ferralith.com/learning, recorded frame by frame on a stepped clock, with short fades so it loops. It shows the real calculator faceplate pressing each key |
| 7, 14 | Native wrapper and Android project | **Rebuilt from this build.** `npm run sync` (Node 24) copied the web build into `www/`, `android/` and `ios/`. The debug APK and the unsigned release bundle (.aab) both rebuilt with no errors |
| | Calculator answers | **Fixed and tested.** After a switch to the S-50 or R-15 RPN and back, the S-30 used the other model's key order, so its key sequences and answers were wrong for the rest of the visit (for example 10 ÷ √3 showed 3.33). The fault was in the original app. A build patch in `tools/rebrand.py` now gives the S-30 its own keys. `tests/calc-check.py` keys every formula row of all 58 shapes on all three calculators, switching model row by row: 7,242 checks, no failures |
| | Brand check | **Clean.** No IS4S, ACCESS Trades, Skills4Success or Skills for Success wording in `src/`, `site/`, `native/www`, the Android and iOS app folders, the files inside the debug APK, or the website demonstration |

| 2 | Calculator brand names | **Two more calculators, renamed.** The Ferralith S-32 and Ferralith N-99 joined the S-30, S-50 and R-15 RPN, with Ferralith as the maker. As with the first three, the key layouts follow the original models, so the IP review in gap 2 covers them too |
| 3 | Store listing assets | **Two screenshots added.** `android-phone-4-calculator-s32.png` and `android-phone-5-calculator-n99.png` (1080x1920) show the S-32 and N-99 with a worked key sequence. The earlier nine are unchanged |
| 7, 14 | Native wrapper and Android project | **Rebuilt with the new calculators.** `npm run sync` copied them into `www/` and the Android app, and the debug APK rebuilt with no errors |
| 3 | Demonstration video | **Recorded again.** `store/shape-canvas-demo-loop.mp4` (84 seconds, 1920x1080) now plays five shapes, one on each calculator, ending on the S-32 and N-99 working out their sums key by key. `store/shape-canvas-demo.mp4` is unchanged and still shows only the S-30 |
| 2 | Calculator brand names | **One more calculator, renamed.** The Ferralith G-2 CAS joined the other five, with Ferralith as the maker. Its key layout follows the original model, so the IP review in gap 2 covers it too. Its algebra engine is nerdamer-prime (MIT), with the licence texts shipped beside it in the app |
| 3 | Store listing assets | **One screenshot added.** `android-phone-6-calculator-g2.png` (1080x1920) shows the G-2 factoring x²−4 and working out 14.2 ÷ (2 sin 72.79°). The two videos do not show the G-2 yet |
| 7, 14 | Native wrapper and Android project | **Rebuilt with the G-2.** `npm run sync` copied it into `www/` and the Android app, and the debug APK rebuilt with no errors. The APK holds the G-2 files and the engine's licence texts |
| 2 | Calculator brand names | **A seventh calculator, renamed.** The Ferralith P-1 CAS joined the other six, with Ferralith as the maker. Its key layout follows the original model, so the IP review in gap 2 covers it too |
| 3 | Store listing assets | **One screenshot added.** `android-phone-7-calculator-p1.png` (1080x1920) shows the P-1 working out √320 and turning 5.25 into 5+1/4 |
| 7, 14 | Native wrapper and Android project | **Rebuilt with the P-1.** `npm run sync` copied it into `www/` and the Android app, and the debug APK rebuilt with no errors |

New since 17 December: the law of sines and cosines on 25 shapes, six new shapes (circle segment, regular polygon, pipe offset, rolling offset, ASA and SSA triangles), inverse trig keyed on all three calculators, labels that keep a steady size at any zoom and move apart when they overlap, a Help panel with every keyboard shortcut, and shapes placed with Enter that no longer land on top of other shapes. The details are in `GAP-ANALYSIS.md`.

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
