# Release-readiness checklists

## Android (Capacitor), NOT ready
- [ ] `npm i @capacitor/core @capacitor/cli @capacitor/android` and `npx cap add android`
- [ ] Play Billing plugin, plus a server `verify-play-purchase` function (purchase token check, acknowledgement)
- [ ] Back-button handling, audio resume on app resume, safe-area insets
- [ ] Privacy policy URL, Data safety form, internal testing track

## Steam (Electron), NOT ready
- [ ] `cd desktop && npm i && npm start` smoke test on Windows
- [ ] Steamworks SDK (greenworks or steamworks.js); microtransaction adapter
- [ ] Steam Cloud saves, controller config, store assets, crash reporting
- [ ] Do not start until the web commercial beta is validated
