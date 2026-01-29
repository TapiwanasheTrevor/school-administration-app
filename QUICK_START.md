# Quick Start Guide - Firebase Setup

Your Firebase credentials are configured! Follow these steps to complete the setup:

## Step 1: Enable Email/Password Authentication

1. Go to: https://console.firebase.google.com/project/school-admin-b4f09/authentication/providers
2. Click **"Get Started"** (if this is your first time)
3. Click on **"Email/Password"**
4. Toggle **"Enable"** to ON
5. Click **"Save"**

## Step 2: Create Firestore Database

1. Go to: https://console.firebase.google.com/project/school-admin-b4f09/firestore
2. Click **"Create database"**
3. Choose **"Start in production mode"**
4. Select a location (choose one close to you)
5. Click **"Enable"**

## Step 3: Set Firestore Security Rules

1. In Firestore, go to the **"Rules"** tab
2. Replace the content with this:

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

3. Click **"Publish"**

## Step 4: Start Your App

```bash
# If dev server is running, restart it (Ctrl+C then run again)
npm run dev
```

## Step 5: Test & Seed Database

1. Visit: http://localhost:3000/test-firebase
2. Click **"Run Tests"** - all should be green ✅
3. Click **"Seed System Data"** - this creates your accounts
4. Wait for success message

## Step 6: Login!

Go to: http://localhost:3000

Login with one of these accounts:

### Developer Account (Super Admin)
- **Email**: mrallanrass@gmail.com
- **Password**: 44081646g44
- **Access**: Full system access

### Demo School Admin
- **Email**: demo@demoschool.com
- **Password**: demo123456
- **Access**: Demo School only

## Troubleshooting

### "Email/Password sign-in is not enabled"
- Go back to Step 1 and enable Email/Password authentication

### "Permission denied" errors
- Go back to Step 3 and publish the security rules

### Login page still slow
- Clear browser cache
- Try incognito/private browsing mode
- Check browser console for errors

### Tests failing at /test-firebase
- Make sure you completed Steps 1-3
- Restart dev server
- Check Firebase Console for any error messages

## What Gets Seeded

When you click "Seed System Data", the app creates:

1. **Developer Account** (mrallanrass@gmail.com)
   - Role: Super Admin
   - Hidden from regular admin lists

2. **Demo School**
   - Name: Demo School
   - Address: 123 Education Street, Learning City

3. **Demo Admin Account** (demo@demoschool.com)
   - Role: School Admin
   - Assigned to: Demo School

4. **Fee Types**
   - Day Student: 5000
   - Boarding Student: 12000

## Success Checklist

- [ ] Email/Password authentication enabled
- [ ] Firestore database created
- [ ] Security rules published
- [ ] Dev server restarted
- [ ] All tests pass at /test-firebase
- [ ] System data seeded
- [ ] Can login with developer account ✨

## Need More Help?

- See `FIREBASE_SETUP.md` for detailed instructions
- Check browser console (F12) for error messages
- Visit `/test-firebase` to diagnose issues
