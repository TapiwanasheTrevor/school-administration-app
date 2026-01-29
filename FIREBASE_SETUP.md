# Firebase Setup Guide

## Quick Start

### 1. Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" or select existing project
3. Follow the setup wizard

### 2. Enable Authentication

1. In Firebase Console, go to **Authentication**
2. Click **Get Started**
3. Go to **Sign-in method** tab
4. Enable **Email/Password** provider:
   - Click on "Email/Password"
   - Toggle "Enable"
   - Click "Save"
5. (Optional) Enable **Google** provider for Google Sign-In

### 3. Create Firestore Database

1. In Firebase Console, go to **Firestore Database**
2. Click **Create database**
3. Choose **Start in production mode** (we'll set rules later)
4. Select a location close to your users
5. Click **Enable**

### 4. Set Up Security Rules

1. In Firestore Database, go to **Rules** tab
2. Replace with these rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // System documents - readable by all, writable by super-admins only
    match /system/{document} {
      allow read: if true;
      allow write: if request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'super-admin';
    }

    // Schools - readable by authenticated users
    match /schools/{schoolId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['super-admin', 'school-admin'];

      // Fee types subcollection
      match /feeTypes/{feeTypeId} {
        allow read: if request.auth != null;
        allow write: if request.auth != null &&
          get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['super-admin', 'school-admin'];
      }
    }

    // Users - users can read their own data, admins can read all
    match /users/{userId} {
      allow read: if request.auth != null &&
        (request.auth.uid == userId ||
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['super-admin', 'school-admin']);
      allow write: if request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['super-admin', 'school-admin'];
    }

    // Students - school-specific access
    match /students/{studentId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['super-admin', 'school-admin'];
    }

    // Payments - school-specific access
    match /payments/{paymentId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null &&
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['super-admin', 'school-admin'];
    }
  }
}
```

3. Click **Publish**

### 5. Get Firebase Configuration

1. In Firebase Console, go to **Project Settings** (gear icon)
2. Scroll to **Your apps** section
3. If no web app exists:
   - Click the **</>** (Web) icon
   - Register your app (you can name it "School Admin")
   - Copy the configuration object
4. If web app exists:
   - Click on your web app
   - Copy the configuration values

### 6. Update .env.local File

1. Open `.env.local` in your project root
2. Replace the placeholder values with your Firebase config:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIza...your-actual-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your-project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456:web:abcdef
```

### 7. Test the Setup

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Open http://localhost:3000

3. You should see the login page load quickly

4. The system will automatically seed with:
   - **Developer Account**: mrallanrass@gmail.com / 44081646g44
   - **Demo School**: Demo School
   - **Demo Admin**: demo@demoschool.com / demo123456

### 8. Verify Seeding

1. Try logging in with the developer account:
   - Email: mrallanrass@gmail.com
   - Password: 44081646g44

2. Check Firebase Console > Firestore Database
   - You should see collections: `system`, `schools`, `users`

## Troubleshooting

### Login Page Not Loading / Slow

- Check browser console for errors
- Verify `.env.local` has correct values
- Restart dev server after changing `.env.local`
- Clear browser cache

### Firebase Not Configured Error

- Make sure `.env.local` exists in project root
- Verify all `NEXT_PUBLIC_FIREBASE_*` variables are set
- Check that values don't contain 'your-api-key-here'

### Authentication Errors

- Verify Email/Password is enabled in Firebase Console
- Check Firestore security rules are published
- Try incognito/private browsing mode

### Seeding Not Working

- Check browser console for errors
- Verify Firestore Database is created
- Check security rules allow writes to `/system` collection
- Try manually running seed from browser console:
  ```javascript
  import { seedSystemData } from '@/lib/seed';
  seedSystemData().then(console.log);
  ```

## Default Accounts

After successful setup:

| Role | Email | Password | Access |
|------|-------|----------|--------|
| Developer (Super Admin) | mrallanrass@gmail.com | 44081646g44 | Full system access |
| Demo School Admin | demo@demoschool.com | demo123456 | Demo school only |

## Security Notes

- The developer account credentials are in the code for initial seeding only
- In production, change the developer password after first login
- Consider removing seed credentials from code after initial deployment
- Never commit `.env.local` to version control (already in .gitignore)
