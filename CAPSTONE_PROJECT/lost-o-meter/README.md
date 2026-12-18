# Lost-o-meter

Lost-o-meter is a Vite + React website for collecting anonymous student feedback during lectures.

## Live website

https://lostometer.niraad.site/

## Requirements

- Node.js 18 or newer
- npm
- A Firebase project for live authentication and database features

## Local setup

Open PowerShell in the project folder:

```powershell
cd "D:\FFT_SHIVAM\CAPSTONE_PROJECT\lost-o-meter"
```

Install dependencies:

```powershell
npm install
```

Create a local environment file:

```powershell
Copy-Item .env.example .env
```

Update `.env` with the Firebase configuration from your Firebase project. The project can also start with the fallback configuration in `src/lib/firebase.js`, but live Firebase features may not work without valid credentials.

Start the development server:

```powershell
npm run dev
```

Open the URL shown by Vite, normally:

```text
http://localhost:5173
```

To make the website available on the same Wi-Fi/LAN:

```powershell
npm run dev -- --host
```

Use the `Network` URL shown in the terminal on another device.

## Build and preview

Create a production build:

```powershell
npm run build
```

Preview the production build locally:

```powershell
npm run preview
```

## Firebase Hosting deployment

Install Firebase CLI:

```powershell
npm install -g firebase-tools
```

Login to Firebase:

```powershell
firebase login
```

Select your Firebase project:

```powershell
firebase use --add
```

Build and deploy:

```powershell
npm run build
firebase deploy --only hosting
```

The deployment URL is shown by Firebase CLI after a successful deployment. The `firebase.json` file is already configured to publish the `dist` folder.

## Tests

Run the test suite:

```powershell
npm test
```
