# School Administration System - Setup Guide

A professional school administration platform for student enrollment, payment tracking, and financial reporting built with Next.js, Firebase, and Firestore.

## Features

- **Firebase Authentication** - Secure email/password authentication for admins
- **Student Management** - Enroll students with detailed information (name, birth date, parent contact, class)
- **Payment Management** - Track manual/cash payments, outstanding balances, and payment history
- **Fee Management** - Create and assign fee types (Day, Boarding) to students
- **Trip Fees** - Manage trip expenses and assign them to specific classes
- **Finance Reports** - Comprehensive analytics with charts, monthly trends, and detailed reports
- **Admin Management** - Create and manage school administrator accounts
- **Developer Dashboard** - Super admin controls for managing schools and admins
- **Professional UI** - Built with shadcn/ui and Tailwind CSS for a modern, responsive design

## Prerequisites

- Node.js 18+
- npm or yarn
- Firebase project setup

## Firebase Setup

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select existing one
3. Enable these services:
   - **Authentication** - Email/Password provider
   - **Firestore Database** - Create in production mode
   - **Security Rules** - Configure as needed (see below)

4. Get your Firebase credentials from Project Settings > General

## Environment Variables

Create `.env.local` file in the root directory with your Firebase configuration:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
```

## Firestore Database Structure

### Collections:

```
schools/
├── {schoolId}
│   ├── schoolData (document)
│   ├── students/ (collection)
│   │   └── {studentId}
│   │       ├── firstName, lastName, fullName
│   │       ├── birthDate, entryNumber
│   │       ├── parentFullName, parentCellphone, houseAddress
│   │       ├── class, enrollmentDate, status
│   │       ├── feeType, amountDue, totalPaid, balance
│   │       └── payments[] (array of payment records)
│   ├── fees/ (collection)
│   │   └── {feeId}
│   │       ├── name (string)
│   │       ├── amount (number)
│   │       ├── description (string)
│   │       └── createdAt (timestamp)
│   ├── tripFees/ (collection)
│   │   └── {tripFeeId}
│   │       ├── name (string)
│   │       ├── amount (number)
│   │       ├── assignedClasses[] (array)
│   │       ├── description (string)
│   │       └── createdAt (timestamp)
│   └── admins/ (collection)
│       └── {adminId}
│           ├── uid (string)
│           ├── email (string)
│           ├── displayName (string)
│           ├── role (string: "school-admin")
│           ├── isActive (boolean)
│           └── createdAt (timestamp)

users/
├── {userId}
    ├── uid (string)
    ├── email (string)
    ├── displayName (string)
    ├── schoolId (string)
    ├── role (string: "super-admin" | "school-admin")
    ├── schoolData (object with name, address, phoneNumber)
    ├── isActive (boolean)
    └── createdAt (timestamp)
```

## Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Allow authenticated users to read their own user data
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    
    // Allow school admins to access their school's data
    match /schools/{schoolId}/{document=**} {
      allow read, write: if request.auth.uid != null;
    }
  }
}
```

## Installation

1. Clone or download the project
2. Install dependencies:
```bash
npm install
```

3. Configure Firebase credentials in `.env.local`

4. Run development server:
```bash
npm run dev
```

5. Open [http://localhost:3000](http://localhost:3000) in your browser

## Initial Setup Steps

### 1. Create a Super Admin Account
- Manually create a user in Firebase Authentication
- Add a document in the `users` collection with:
  - `uid`: Firebase user UID
  - `email`: Admin email
  - `role`: "super-admin"
  - `displayName`: Admin name
  - `isActive`: true

### 2. Create School Accounts
- Use Developer Dashboard (accessible only to super-admins)
- Or manually add documents to `schools` collection:
  ```json
  {
    "name": "School Name",
    "address": "School Address",
    "phoneNumber": "Phone Number",
    "isActive": true,
    "createdAt": "timestamp"
  }
  ```

### 3. Create School Admin Accounts
- Navigate to Dashboard > Admin Accounts
- Click "Create Admin" to add new administrators for your school
- They can then access their school's dashboard using their email and password

## Usage Guide

### For School Administrators

1. **Login**: Use email and password to access the dashboard
2. **Student Management**: 
   - Go to Students tab
   - Click "Enroll New Student" to add students
   - Search and view student details
3. **Payment Management**:
   - Track student payments by status
   - Click on a student to record payments
   - View payment history
4. **Fee Types**:
   - Create different fee types (Day, Boarding, etc.)
   - Assign them to students
5. **Trip Fees**:
   - Create trip expenses
   - Assign to specific classes
6. **Finance Reports**:
   - View comprehensive financial analytics
   - Export reports as CSV
   - Track collection rates and outstanding balances
7. **Admin Accounts**:
   - Create additional admin accounts for your school
   - Manage admin access

### For Super Administrators (Developer)

1. **Login**: Use super-admin credentials
2. **Developer Dashboard**: Access system-wide controls
3. **School Management**:
   - View all schools
   - Monitor student and admin counts
   - Activate/deactivate schools
4. **Admin Management**:
   - View all administrators
   - Activate/deactivate admin accounts
5. **System Analytics**:
   - Monitor overall system health
   - View statistics across all schools

## Deployment to Vercel

1. Push code to GitHub repository
2. Connect repository to Vercel project
3. Add environment variables in Vercel Project Settings
4. Deploy and access your live application

## Customization

### Modify Colors
Edit `/app/globals.css` to change the color theme:
- Primary color: `--primary`
- Secondary color: `--secondary`
- Accent color: `--accent`
- Destructive color: `--destructive`

### Add Custom Classes
Edit the `CLASSES` array in:
- `/components/student-enrollment-form.tsx`
- `/app/dashboard/trip-fees/page.tsx`

### Modify Fee Types
The system supports any fee type names (Day, Boarding, etc.). Create them dynamically in the Fee Types management page.

## Troubleshooting

### Authentication Issues
- Verify Firebase credentials in `.env.local`
- Check Firebase Authentication is enabled
- Ensure user exists in Firebase Authentication console

### Database Issues
- Verify Firestore database is created in production mode
- Check security rules allow authenticated access
- Ensure collections are created with proper structure

### Payment Tracking
- Make sure students have fee types assigned before recording payments
- Check that amount paid doesn't exceed amount due (system allows overpayment)
- Review payment history in student detail view

## Support

For issues or questions:
1. Check Firebase Console for error messages
2. Review browser console for JavaScript errors
3. Verify all required collections exist in Firestore
4. Check that all environment variables are set correctly

## Features Implemented

✅ Firebase Authentication (Email/Password)
✅ Student enrollment and management
✅ Student search by name, surname, or phone
✅ Payment tracking with manual payment recording
✅ Fee types creation and assignment
✅ Trip fees management with class assignment
✅ Finance reports with charts and analytics
✅ Admin account creation and management
✅ Developer/Super admin dashboard
✅ School account management and status control
✅ Payment status indicators (red for outstanding, green for paid)
✅ Export financial reports as CSV
✅ Responsive UI for mobile and desktop
✅ Professional color scheme and styling

## Technology Stack

- **Frontend**: Next.js 16, React 19, TypeScript
- **UI Library**: shadcn/ui, Radix UI
- **Styling**: Tailwind CSS v4
- **Charts**: Recharts
- **Database**: Firebase Firestore
- **Authentication**: Firebase Authentication
- **Deployment**: Vercel (recommended)

---

**Version**: 1.0.0
**Last Updated**: January 2026
