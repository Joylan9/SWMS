# Android app (APK)

The Android app is a small shell (a "Trusted Web Activity") that opens the live customer site full-screen, with no browser bar. It is built by GitHub Actions from `android/twa-manifest.template.json`.

**Updates:** the app shows the live website, so every website deploy reaches installed phones by itself, with no new APK and no reinstall. A new APK is only needed to change the app's name, icon or colours.

**Sharing:** after the build, the install file is at a permanent link:
`https://github.com/<owner>/<repo>/releases/download/android-latest/swms.apk`
Share that link. The site's Install page shows it as the "Download APK" button automatically. (The repository must be public for strangers to download from it. For a private repo, download the file and host it somewhere public.)

## One-time setup (repo admin)

Do this after the website is live (see `deployment.md`).

1. **Make a signing key.** Keep this file safe. If it is lost, phones cannot update the app. Install Java (JDK 17), then run:

   ```powershell
   keytool -genkeypair -v -keystore swms.keystore -alias swms -keyalg RSA -keysize 2048 -validity 10000
   ```

   Use the same password for the keystore and the key when asked. Never commit this file.
2. **Turn it into text for GitHub:**

   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("swms.keystore")) | Set-Clipboard
   ```
3. **Add GitHub secrets:** `ANDROID_KEYSTORE_BASE64` (the text from step 2) and `ANDROID_KEYSTORE_PASSWORD`.
4. **Add GitHub variables:** `WEB_HOST` (the customer site's address without `https://`, for example `app.yourdomain.in`). Optional: `ANDROID_PACKAGE_ID` (default `app.swms.customer`; it cannot change after you publish).
5. **Build:** Actions tab, "Build Android app (APK)", Run workflow. The log prints a line `SHA256: ...`.
6. **Link the app to the site.** Copy that SHA256 value into the repository variable `ANDROID_CERT_SHA256`, then re-run the "Test and deploy" workflow. This publishes `/.well-known/assetlinks.json`, which makes Android hide the browser bar. Without it the app still works but shows a URL bar.
7. Install the APK on a phone and check the bar is gone.

## Notes

- Phones ask permission to install apps from outside the Play Store ("unknown sources"). This is normal for a shared APK.
- Publishing on Google Play later uses the same project (build an App Bundle instead); the Play account is a paid one-time fee.
- The configuration was written from Bubblewrap's documented settings but has not been run, because it needs the live site and your signing key. Expect to adjust it on the first run.
