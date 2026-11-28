# Firebase App Check

The project uses the installed official Firebase SDK (`firebase/app-check`). The shared Firebase getter initializes `ReCaptchaEnterpriseProvider` exactly once before returning the app to Authentication, Firestore, or AI Logic. Automatic token refresh is enabled. Missing configuration or initialization errors stop service access; no debug token or validation bypass is configured.

## Public site key in Lovable

Your previously supplied public site key is already set in the project's `.env` as `VITE_RECAPTCHA_ENTERPRISE_SITE_KEY`. To replace it, provide the new **public site key** in Lovable chat and ask to update that variable, or edit that entry in Lovable's code editor. Do not provide a Google Cloud private credential or Gemini API key. Publish again after changing it so the published app uses the new value.

## Verify actual tokens

1. Add the actual preview hostname and, after publishing, the published hostname to this key's allowed domains in Google Cloud → reCAPTCHA Enterprise. For local development, allow `localhost` only if you intend to test there; do not use debug tokens.
2. In the app, open AI Studio and run a summary using real text. Open browser Developer Tools → Network. Look for `exchangeRecaptchaEnterpriseToken` on `firebaseappcheck.googleapis.com`. A successful response must contain an App Check token, not just a successful reCAPTCHA assessment.
3. The Firebase AI Logic request should carry `X-Firebase-AppCheck` and return an answer. Treat token values as credentials: do not copy them into chat, screenshots, or logs.
4. Check Firebase Console → App Check → API request metrics for verified requests (metrics may be delayed). Keep enforcement enabled.

For a preview-only console diagnostic, run:

```js
await import('/src/lib/firebase.ts').then(m => m.verifyFirebaseAppCheck())
```

This forces the SDK to fetch a fresh token and returns only `{ verified: true }`, never the token. It throws when verification fails. The development import URL is not available on the published app; use Network and Firebase metrics there instead.

Successful initialization alone does not prove token generation or service acceptance. Allowed domains, Firebase registration, connectivity, and the provider's assessment must also succeed.