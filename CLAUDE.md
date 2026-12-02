# Aqua Kart

A water purifier e-commerce monorepo with three roles: **customer**, **dealer** and **admin**.

| Folder | What it is |
|---|---|
| `Admin/aqua-kart-admin` | Next.js admin panel **and** the backend API for the mobile app. Deployed on Vercel at https://aqua-kart.vercel.app |
| `Mobile app/Aqua-Kart/Aqua-Kart` | .NET MAUI app for customers and dealers (Android is the only platform set up) |
| `Automation` | Empty, reserved |

Backend services: Firebase (Authentication, Firestore, Cloud Messaging) and Cloudinary (images). GitHub repo is private; `main` deploys to Vercel.

## How the user wants me to work

The user is **learning Next.js and TypeScript**.

- Beginner-friendly code: simple interfaces and functions, no complicated generics or utility types, no unnecessary abstractions, no new libraries unless needed.
- Small components, async/await, clear names, comments that explain *why*.
- Separate components, API routes and business logic. Do not duplicate functionality: inspect existing code before adding more.
- Briefly explain decisions.
- Do **not** install or configure the Firebase Emulator, Java or the Firebase CLI. The user's PC becomes slow.
- Do **not** claim anything works against real Firebase or a real device unless it was actually tested that way.
- Never expose Firebase Admin credentials or the Cloudinary secret to a browser or the mobile app.
- Ask before committing or pushing. A push to `main` redeploys Vercel.
- Commit messages end with: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`

## Architecture decision: the mobile app talks to the Next.js API

```text
MAUI app ── sign in ───────────────► Firebase Authentication (client SDK)
MAUI app ── request + ID token ────► Next.js API ── Admin SDK ──► Firestore
```

- The mobile app does **not** read Firestore directly. The deployed Firestore rules are **deny-all**.
- The Admin SDK ignores rules, so **every API route must check the user itself** (admin session, or `verifyMobileToken` and a role check).
- Roles and statuses are set by the server only. The app never sends `role: admin`, `isBlocked` or `dealerStatus`.
- Dealer (wholesale) prices live in a separate collection and are only ever returned to approved dealers.

## Admin app (`Admin/aqua-kart-admin`)

Next.js **16** (App Router, Turbopack), React 19, TypeScript strict, Tailwind CSS 4.

- `AGENTS.md` says this is not the Next.js you know. Read the relevant guide in `node_modules/next/dist/docs/` before writing Next.js code. Examples: middleware is now `src/proxy.ts`, and route `params` are Promises.
- Admin login: Firebase client SDK on the login page, then `POST /api/auth/session` creates an HTTP-only session cookie (`admin_session`). The `admin: true` custom claim is required. `src/proxy.ts` protects `/dashboard/*`.
- Admin API routes call `getAdminSession()` (`src/lib/session.ts`) and return 401 if missing. Errors are `{ error: "message" }`.
- Pattern per module: page in `src/app/dashboard/*`, components in `src/components/*`, client service in `src/services/*`, API in `src/app/api/*`, shared server code in `src/lib/*`, types in `src/types/*`.

### Mobile API (`src/app/api/mobile/*`)

| Route | Access | Purpose |
|---|---|---|
| `POST register` | Signed in (Firebase token) | Creates `users/{uid}`. Dealers start `pending`. Never overwrites an existing profile |
| `GET me` | Signed in | The user's own role and status |
| `GET categories`, `GET products` | **Public** | Active items. Wholesale prices only for approved dealers (`src/lib/catalog-viewer.ts`) |
| `POST device-tokens`, `POST device-tokens/remove` | Signed in | Save or deactivate the device's push token |

Guards for future routes: `requireActiveCustomer()` (`customer-auth.ts`) and `requireApprovedDealer()` (`dealer-auth.ts`). Both use `verifyMobileToken()` (`mobile-auth.ts`).

### Firestore collections

| Collection | Notes |
|---|---|
| `users/{uid}` | name, email, phone, role (`customer`, `dealer`, `admin`), isBlocked, createdAt, updatedAt. Dealers also: businessName, businessAddress, dealerStatus (`pending`, `approved`, `rejected`), approvedAt, rejectedAt, rejectionReason |
| `users/{uid}/fcmTokens/{id}` | token, platform, isActive. Read by the notification sender |
| `deviceTokenOwners/{id}` | Which user a device token currently belongs to |
| `categories`, `products` | Products have `isFeatured` for the mobile home page. There is no admin toggle for it yet |
| `dealerPrices/{productId}` | wholesalePrice. Never send to customers |
| `orders`, `serviceBookings`, `notifications` | Built in the admin panel. No customer-facing API yet |
| `locks/categoryNames` | Used in transactions to keep category names unique |

### Admin modules that exist (all backed by real APIs)

Login, dashboard (**still sample data**), categories, products (with dealer wholesale price), customers (block/unblock only), dealers (approve, reject, block, unblock), orders (status and payment transitions), service bookings, notifications (FCM push), Cloudinary image uploads (JPEG, PNG, WebP, max 5 MB). The profile page is still sample data.

### Environment variables

Local file `Admin/aqua-kart-admin/.env.local` (git-ignored, **copy it when moving the folder**) and Vercel project settings:

- `NEXT_PUBLIC_FIREBASE_{API_KEY, AUTH_DOMAIN, PROJECT_ID, STORAGE_BUCKET, MESSAGING_SENDER_ID, APP_ID}`
- `FIREBASE_ADMIN_{PROJECT_ID, CLIENT_EMAIL, PRIVATE_KEY}` (private key in quotes, with literal `\n`)
- `CLOUDINARY_{CLOUD_NAME, API_KEY, API_SECRET}`

### Commands (run in `Admin/aqua-kart-admin`)

```text
npm install
npm run dev
npm run build
node node_modules/typescript/bin/tsc --noEmit --incremental false
node node_modules/eslint/bin/eslint.js . --max-warnings 0
node --env-file=.env.local scripts/set-admin.mjs <email>    # gives a Firebase user the admin claim
```

### Known gotchas

- `package.json` has an `overrides` entry pinning `jwks-rsa` to 3.2.2. Version 4 loads the ESM-only `jose` with `require()` and crashes on Vercel (`ERR_REQUIRE_ESM`). Do not remove it without testing on Vercel.
- Vercel limits request bodies to about 4.5 MB, so image uploads above that fail on the live site.
- `firestore.rules` is a **proposal that has never been deployed**, and its `serviceBookings` section is out of date. Fix it before ever publishing. `npm run test:rules` needs the emulator, so it was run only once.
- The first admin account was created by hand during setup and should be replaced with the owner's real admin email.

## Mobile app (`Mobile app/Aqua-Kart/Aqua-Kart`)

.NET 10 MAUI, MVVM with CommunityToolkit.Mvvm, XAML source generation. App ID `com.aquakart.app`, minimum Android 6.0.

- **Firebase**: `Plugin.Firebase.Auth` and `Plugin.Firebase.CloudMessaging` (Android only). Config is in `Platforms/Android/google-services.json` (safe to commit, contains no private key). No `.env` file exists for the app.
- **API**: `Services/Api` (`ApiClient`, `AuthorizationHandler` adds the Firebase ID token). Address is in `Services/Api/ApiConfiguration.cs`. Debug builds currently use the live server `https://aqua-kart.vercel.app/`. For a local server use `http://10.0.2.2:3000/` on an emulator, or `adb reverse tcp:3000 tcp:3000` with `http://localhost:3000/` on a phone.
- **Flow** (`Navigation/AppFlow.cs`): the app starts on **Home even when signed out**. Adding to cart, or opening Cart or Profile, asks the visitor to sign in (`Services/Shopping/ShoppingGate.cs`, `Controls/GuestPromptView`). After sign-in, the profile decides the screen: customer shell, dealer shell, status page (pending, rejected, blocked) or the "finish registration" form.
- **Shells**: `CustomerShell` (Home, Shop, Cart, Profile) is used by visitors and customers. `DealerShell` has Home, Shop, Profile. `AppShell` is the startup shell (startup, login, account status).
- **Screens**: `Views/Auth` (login, register for both roles with a role switch), `Views/Home`, `Views/Catalog` (shop with search and categories), `Views/Cart` and `Views/Profile` (cart is a placeholder), `Views/Shared`. Shared styles are in `Resources/Styles/AuthStyles.xaml` and `ShopStyles.xaml`.
- **Push**: `Services/Notifications/PushNotificationService.cs` asks permission, saves the token after sign-in and deactivates it at sign-out.
- Build: `dotnet build -f net10.0-android -c Debug` (the first build takes about 15 minutes).

## Status

**Done**: admin panel modules above, Vercel deployment, mobile sign-in, registration for customers and dealers, public home page and shop, push token registration, seeded demo data (5 categories and 50 products, including 8 featured).

**Not tested on a real device or with a real signed-in user**: the home page design (status bar and safe-area spacing are unchecked), registration end to end, push delivery.

**Next ideas**: cart and order placing for customers, dealer bulk ordering, product details screen, admin toggle for `isFeatured`, service booking from the app, dashboard with real data, forgot and change password for the admin, restoring stock when an order is cancelled.

## Testing approach used so far

There is no test suite in the repo apart from `tests/firestore.rules.test.mjs`. API routes were checked with throwaway scripts that load the real route files with a fake database and fake sign-in, so nothing touched Firebase. Never create or forge an admin session to test.
