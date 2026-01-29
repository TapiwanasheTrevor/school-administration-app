# Data Isolation & Security Architecture

## Overview
This application ensures complete data isolation between schools. Each school can only access its own data, preventing any cross-school data leakage.

## Access Control Structure

### User Roles

1. **Super Admin (Developer)**
   - Role: `super-admin`
   - Access: All schools and system-wide settings
   - Can: Register new schools, create admin accounts, edit school details
   - schoolId: N/A (not bound to any school)

2. **School Admin**
   - Role: `school-admin`
   - Access: Only their own school's data
   - Can: Manage students, payments, classes, fees within their school
   - schoolId: Required (bound to specific school)

## Data Structure

### Schools Collection
```
schools/
  {schoolId}/
    - name
    - email
    - phoneNumber
    - address
    - isActive
    - createdAt

    students/
      {studentId}/
        - firstName
        - lastName
        - schoolId (redundant for security)
        - ... student data

        billingPeriods/
          {periodId}/
            - billing period data

    admins/
      {adminId}/
        - uid
        - email
        - displayName
        - role
        - isActive

    classes/
      {classId}/
        - class data

    fees/
      {feeId}/
        - fee type data

    terms/
      {termId}/
        - term data

    billingJobs/
      {jobId}/
        - billing job data
```

### Users Collection (Global)
```
users/
  {userId}/
    - uid
    - email
    - displayName
    - schoolId (critical for isolation)
    - role
    - isActive
```

## Data Isolation Enforcement

### 1. Authentication Context
The `useAuth()` hook provides:
- `userData.schoolId` - The school ID for the current user
- `userData.role` - The user's role (super-admin or school-admin)

Every school-admin user MUST have a `schoolId`.

### 2. Firestore Query Pattern

All school-admin queries MUST use the schoolId:

```typescript
// ✅ CORRECT - Uses schoolId
const studentsRef = collection(db, 'schools', userData.schoolId, 'students');
const studentsSnapshot = await getDocs(studentsRef);

// ❌ WRONG - Would expose all schools' data
const studentsRef = collectionGroup(db, 'students');
const studentsSnapshot = await getDocs(studentsRef);
```

### 3. Path Construction

Always construct paths with schoolId first:

```typescript
// Student path
schools/{schoolId}/students/{studentId}

// Billing period path
schools/{schoolId}/students/{studentId}/billingPeriods/{periodId}

// Terms path
schools/{schoolId}/terms/{termId}
```

### 4. Component-Level Checks

Every component that accesses data should:

```typescript
const { userData } = useAuth();

// Check if schoolId exists (for school-admin)
if (!userData?.schoolId && userData?.role === 'school-admin') {
  return <div>No school access</div>;
}

// Use schoolId in all queries
const dataRef = collection(db, 'schools', userData.schoolId, 'collection');
```

## Security Rules (Firestore)

Add these rules to `firestore.rules`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper functions
    function isAuthenticated() {
      return request.auth != null;
    }

    function getUserData() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid)).data;
    }

    function isSuperAdmin() {
      return isAuthenticated() && getUserData().role == 'super-admin';
    }

    function isSchoolAdmin(schoolId) {
      return isAuthenticated() &&
             getUserData().role == 'school-admin' &&
             getUserData().schoolId == schoolId;
    }

    function hasSchoolAccess(schoolId) {
      return isSuperAdmin() || isSchoolAdmin(schoolId);
    }

    // Schools collection
    match /schools/{schoolId} {
      // Only super-admin can read/write school documents
      allow read: if hasSchoolAccess(schoolId);
      allow write: if isSuperAdmin();

      // Students
      match /students/{studentId} {
        allow read, write: if hasSchoolAccess(schoolId);

        // Billing periods
        match /billingPeriods/{periodId} {
          allow read, write: if hasSchoolAccess(schoolId);
        }
      }

      // Admins
      match /admins/{adminId} {
        allow read: if hasSchoolAccess(schoolId);
        allow write: if isSuperAdmin();
      }

      // Classes
      match /classes/{classId} {
        allow read, write: if hasSchoolAccess(schoolId);
      }

      // Fee types
      match /fees/{feeId} {
        allow read, write: if hasSchoolAccess(schoolId);
      }

      // Terms
      match /terms/{termId} {
        allow read, write: if hasSchoolAccess(schoolId);
      }

      // Billing jobs
      match /billingJobs/{jobId} {
        allow read, write: if hasSchoolAccess(schoolId);
      }
    }

    // Users collection (global)
    match /users/{userId} {
      // Users can only read their own data
      allow read: if isAuthenticated() && request.auth.uid == userId;
      // Only super-admin can write user data
      allow write: if isSuperAdmin();
    }
  }
}
```

## Critical Security Checks

### When Enrolling a Student
```typescript
// ✅ ALWAYS include schoolId from authenticated user
const studentData = {
  ...formData,
  schoolId: userData.schoolId, // Critical!
  enrollmentDate: Timestamp.now(),
};

const studentsRef = collection(db, 'schools', userData.schoolId, 'students');
await addDoc(studentsRef, studentData);
```

### When Fetching Data
```typescript
// ✅ ALWAYS filter by schoolId
const studentsRef = collection(db, 'schools', userData.schoolId, 'students');
const q = query(studentsRef, where('isActive', '==', true));
const snapshot = await getDocs(q);
```

### When Creating References
```typescript
// ✅ ALWAYS use schoolId in document paths
const studentRef = doc(db, 'schools', userData.schoolId, 'students', studentId);
```

## Admin Account Creation Flow

### For Super Admin (Developer):
1. Login with super-admin credentials
2. Navigate to Developer dashboard
3. Can see ALL schools and ALL admin users
4. Can register new schools with initial admin
5. Can create additional admins for any school
6. Can edit school details
7. Can activate/deactivate schools and admins

### For School Admin:
1. Login with school-admin credentials
2. Automatically scoped to their school only
3. Cannot see other schools' data
4. Cannot create other admin accounts
5. Cannot access developer dashboard
6. Can manage students, payments, classes within their school

## Testing Data Isolation

### Test Cases:

1. **Test: School Admin Cannot Access Other School's Data**
   - Create two schools with different admins
   - Login as School A admin
   - Try to manually construct URL to School B student
   - Verify: Access denied or no data shown

2. **Test: School Admin Cannot Query Across Schools**
   - Use browser console to attempt cross-school query
   - Verify: Firestore rules block the query

3. **Test: Super Admin Can Access All Schools**
   - Login as super-admin
   - Verify can see all schools in developer dashboard
   - Verify can manage any school's data

4. **Test: SchoolId is Always Used in Queries**
   - Review all queries in the codebase
   - Verify each query includes schoolId in path

5. **Test: No Collection Group Queries**
   - Search codebase for `collectionGroup`
   - Verify none exist (they bypass school isolation)

## Common Security Pitfalls to Avoid

### ❌ DON'T DO THIS:
```typescript
// Using collection group (exposes all schools)
const studentsQuery = collectionGroup(db, 'students');

// Hardcoding schoolId
const schoolId = 'some-hardcoded-id';

// Not checking for schoolId
const studentsRef = collection(db, 'schools', schoolId, 'students');

// Using global collections for school-specific data
const dataRef = collection(db, 'students'); // Wrong!
```

### ✅ DO THIS:
```typescript
// Always use user's schoolId
const { userData } = useAuth();
if (!userData?.schoolId) {
  return <div>Access denied</div>;
}

// Use schoolId in paths
const studentsRef = collection(db, 'schools', userData.schoolId, 'students');

// Validate schoolId exists
if (!userData.schoolId) {
  throw new Error('School ID required');
}
```

## Audit Checklist

Before deploying, verify:

- [ ] All queries include schoolId in path
- [ ] No collectionGroup queries used
- [ ] Firestore security rules deployed
- [ ] Super admin can only be created by developer
- [ ] School admin cannot access developer dashboard
- [ ] School admin cannot see other schools' data
- [ ] SchoolId is stored in user document
- [ ] SchoolId is checked in all components
- [ ] Error handling for missing schoolId
- [ ] Inactive schools/admins cannot login

## Monitoring & Logging

Log all cross-school access attempts:

```typescript
if (attemptedSchoolId !== userData.schoolId && userData.role !== 'super-admin') {
  console.error('Unauthorized cross-school access attempt', {
    userId: userData.uid,
    userSchool: userData.schoolId,
    attemptedSchool: attemptedSchoolId,
    timestamp: new Date(),
  });

  // Could also send to monitoring service
  // reportSecurityIncident(...)
}
```

## Summary

**Key Principle**: Every school-admin operation MUST use their `userData.schoolId` in the Firestore path. The super-admin role is the only exception, having full access to all schools for administrative purposes.

**Data Isolation Flow**:
1. User logs in → Auth system assigns role and schoolId
2. Component mounts → useAuth() provides userData with schoolId
3. Query constructed → Always includes userData.schoolId in path
4. Firestore rules → Verify user has access to requested schoolId
5. Data returned → Only from user's school

This architecture ensures that even if client-side code has bugs, Firestore security rules provide a second layer of protection against data leakage.
