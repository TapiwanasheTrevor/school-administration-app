/**
 * Firebase Configuration Verification Utility
 * Run this in browser console to test Firebase setup
 */

import { auth, db, firebaseConfigured } from './firebase';
import { checkSystemSeeded, seedSystemData } from './seed';

export async function verifyFirebaseSetup() {
  console.log('🔍 Verifying Firebase Setup...\n');

  // Check 1: Configuration
  console.log('1️⃣ Checking Firebase Configuration...');
  if (!firebaseConfigured) {
    console.error('❌ Firebase is NOT configured properly');
    console.error('   Please update .env.local with your Firebase credentials');
    console.error('   See FIREBASE_SETUP.md for instructions');
    return false;
  }
  console.log('✅ Firebase configuration found\n');

  // Check 2: Auth instance
  console.log('2️⃣ Checking Firebase Auth...');
  if (!auth) {
    console.error('❌ Firebase Auth not initialized');
    return false;
  }
  console.log('✅ Firebase Auth initialized\n');

  // Check 3: Firestore instance
  console.log('3️⃣ Checking Firestore Database...');
  if (!db) {
    console.error('❌ Firestore not initialized');
    return false;
  }
  console.log('✅ Firestore initialized\n');

  // Check 4: System seeding status
  console.log('4️⃣ Checking system seed status...');
  try {
    const isSeeded = await checkSystemSeeded();
    if (isSeeded) {
      console.log('✅ System already seeded');
      console.log('   You can now login with:');
      console.log('   - Developer: mrallanrass@gmail.com / 44081646g44');
      console.log('   - Demo Admin: demo@demoschool.com / demo123456\n');
    } else {
      console.log('⚠️  System not seeded yet');
      console.log('   Seeding will happen automatically on first login page load');
      console.log('   Or run: seedSystemData() manually\n');
    }
  } catch (error) {
    console.error('❌ Error checking seed status:', error);
    console.log('   This might indicate Firestore permissions issue\n');
  }

  console.log('🎉 Firebase setup verification complete!\n');
  console.log('Next steps:');
  console.log('1. Start dev server: npm run dev');
  console.log('2. Open http://localhost:3000');
  console.log('3. Login page should load quickly');
  console.log('4. Use developer account to login\n');

  return true;
}

// Seed data manually
export async function manualSeed() {
  console.log('🌱 Starting manual seed...\n');
  try {
    const result = await seedSystemData();
    if (result.success) {
      console.log('✅ Seed successful:', result.message);
      console.log('\nYou can now login with:');
      console.log('- Developer: mrallanrass@gmail.com / 44081646g44');
      console.log('- Demo Admin: demo@demoschool.com / demo123456');
    } else {
      console.error('❌ Seed failed:', result.message);
    }
    return result;
  } catch (error) {
    console.error('❌ Seed error:', error);
    return { success: false, message: String(error) };
  }
}

// Export for browser console usage
if (typeof window !== 'undefined') {
  (window as any).verifyFirebaseSetup = verifyFirebaseSetup;
  (window as any).manualSeed = manualSeed;
  console.log('Firebase verification tools loaded!');
  console.log('Run: verifyFirebaseSetup() to check your setup');
  console.log('Run: manualSeed() to seed data manually');
}
