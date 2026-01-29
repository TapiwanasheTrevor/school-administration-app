'use client';

import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from './firebase';

// Seed data is stored in Firestore only - credentials are hidden from UI
// Developer: mrallanrass@gmail.com / 44081646g44 (DO NOT expose in UI)
// Demo Admin: demo@demoschool.com / demo123456

interface SeedResult {
  success: boolean;
  message: string;
}

// Quick check if system is seeded (fast - just checks one document)
export async function checkSystemSeeded(): Promise<boolean> {
  try {
    const seedCheckRef = doc(db, 'system', 'seed-status');
    const seedCheck = await getDoc(seedCheckRef);
    return seedCheck.exists() && seedCheck.data()?.completed === true;
  } catch {
    return false;
  }
}

// Full system seed - creates developer, demo school, and demo admin
export async function seedSystemData(): Promise<SeedResult> {
  try {
    // Quick check if already seeded
    const seedStatusRef = doc(db, 'system', 'seed-status');
    const seedStatus = await getDoc(seedStatusRef);
    
    if (seedStatus.exists() && seedStatus.data()?.completed) {
      return { success: true, message: 'System already seeded' };
    }

    const now = new Date().toISOString();
    let developerUid: string | null = null;
    let demoAdminUid: string | null = null;

    // 1. Create Developer Account (super-admin) - hidden from all users
    try {
      const devCredential = await createUserWithEmailAndPassword(
        auth,
        'mrallanrass@gmail.com',
        '44081646g44'
      );
      developerUid = devCredential.user.uid;

      await setDoc(doc(db, 'users', developerUid), {
        email: 'mrallanrass@gmail.com',
        displayName: 'System Developer',
        role: 'super-admin',
        isSystemAccount: true, // Hidden from user lists
        isActive: true,
        createdAt: now,
        updatedAt: now,
        lastLogin: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      });

      await auth.signOut();
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        // Developer already exists in Auth, get their UID
        try {
          const devLogin = await signInWithEmailAndPassword(auth, 'mrallanrass@gmail.com', '44081646g44');
          developerUid = devLogin.user.uid;
          
          // Ensure Firestore doc exists
          const devDocRef = doc(db, 'users', developerUid);
          const devDoc = await getDoc(devDocRef);
          if (!devDoc.exists()) {
            await setDoc(devDocRef, {
              email: 'mrallanrass@gmail.com',
              displayName: 'System Developer',
              role: 'super-admin',
              isSystemAccount: true,
              isActive: true,
              createdAt: now,
              updatedAt: now,
              lastLogin: null,
              failedLoginAttempts: 0,
              lockedUntil: null,
            });
          }
          await auth.signOut();
        } catch {
          // Continue without developer UID
        }
      }
    }

    // 2. Create Demo School
    const demoSchoolId = 'demo-school';
    await setDoc(doc(db, 'schools', demoSchoolId), {
      name: 'Demo School',
      address: '123 Education Street, Learning City',
      phone: '+1234567890',
      email: 'info@demoschool.com',
      isActive: true,
      isDemo: true,
      createdAt: now,
      updatedAt: now,
      createdBy: developerUid,
    });

    // 3. Create Demo Admin Account
    try {
      const demoCredential = await createUserWithEmailAndPassword(
        auth,
        'demo@demoschool.com',
        'demo123456'
      );
      demoAdminUid = demoCredential.user.uid;

      await setDoc(doc(db, 'users', demoAdminUid), {
        email: 'demo@demoschool.com',
        displayName: 'Demo Administrator',
        role: 'school-admin',
        schoolId: demoSchoolId,
        schoolName: 'Demo School',
        isActive: true,
        createdAt: now,
        updatedAt: now,
        lastLogin: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      });

      await auth.signOut();
    } catch (err: any) {
      if (err.code === 'auth/email-already-in-use') {
        try {
          const demoLogin = await signInWithEmailAndPassword(auth, 'demo@demoschool.com', 'demo123456');
          demoAdminUid = demoLogin.user.uid;
          
          const demoDocRef = doc(db, 'users', demoAdminUid);
          const demoDoc = await getDoc(demoDocRef);
          if (!demoDoc.exists()) {
            await setDoc(demoDocRef, {
              email: 'demo@demoschool.com',
              displayName: 'Demo Administrator',
              role: 'school-admin',
              schoolId: demoSchoolId,
              schoolName: 'Demo School',
              isActive: true,
              createdAt: now,
              updatedAt: now,
              lastLogin: null,
              failedLoginAttempts: 0,
              lockedUntil: null,
            });
          }
          await auth.signOut();
        } catch {
          // Continue
        }
      }
    }

    // 4. Create default fee types for demo school
    await setDoc(doc(db, 'schools', demoSchoolId, 'feeTypes', 'day-student'), {
      name: 'Day Student',
      amount: 5000,
      description: 'Standard day student fees',
      isActive: true,
      createdAt: now,
    });

    await setDoc(doc(db, 'schools', demoSchoolId, 'feeTypes', 'boarding-student'), {
      name: 'Boarding Student',
      amount: 12000,
      description: 'Boarding student fees including accommodation',
      isActive: true,
      createdAt: now,
    });

    // 5. Mark system as seeded
    await setDoc(seedStatusRef, {
      completed: true,
      seedDate: now,
      developerUid,
      demoSchoolId,
      demoAdminUid,
      version: '1.0.0',
    });

    return { success: true, message: 'System seeded successfully' };
  } catch (error: any) {
    console.error('Seed error:', error);
    return { success: false, message: error.message || 'Failed to seed system' };
  }
}
