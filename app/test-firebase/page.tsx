'use client';

import { useState } from 'react';
import { firebaseConfigured, auth, db } from '@/lib/firebase';
import { checkSystemSeeded, seedSystemData } from '@/lib/seed';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CheckCircle2, XCircle, Loader2, AlertCircle } from 'lucide-react';

export default function TestFirebasePage() {
  const [testing, setTesting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [results, setResults] = useState<any>(null);

  const runTests = async () => {
    setTesting(true);
    const testResults: any = {
      config: false,
      auth: false,
      firestore: false,
      seeded: false,
      errors: [],
    };

    try {
      // Test 1: Configuration
      testResults.config = firebaseConfigured;
      if (!firebaseConfigured) {
        testResults.errors.push('Firebase not configured - check .env.local');
      }

      // Test 2: Auth
      testResults.auth = !!auth;
      if (!auth) {
        testResults.errors.push('Firebase Auth not initialized');
      }

      // Test 3: Firestore
      testResults.firestore = !!db;
      if (!db) {
        testResults.errors.push('Firestore not initialized');
      }

      // Test 4: Check seeding
      if (db) {
        try {
          const isSeeded = await checkSystemSeeded();
          testResults.seeded = isSeeded;
          if (!isSeeded) {
            testResults.errors.push('System not seeded yet - click "Seed System Data" button');
          }
        } catch (error: any) {
          testResults.errors.push(`Seed check failed: ${error.message}`);
        }
      }
    } catch (error: any) {
      testResults.errors.push(`Test error: ${error.message}`);
    }

    setResults(testResults);
    setTesting(false);
  };

  const runSeed = async () => {
    setSeeding(true);
    try {
      const result = await seedSystemData();
      if (result.success) {
        alert('✅ Seed successful! You can now login with:\n\nDeveloper: mrallanrass@gmail.com / 44081646g44\nDemo Admin: demo@demoschool.com / demo123456');
        // Re-run tests to update status
        await runTests();
      } else {
        alert(`❌ Seed failed: ${result.message}`);
      }
    } catch (error: any) {
      alert(`❌ Seed error: ${error.message}`);
    }
    setSeeding(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-2xl mx-auto">
        <Card className="p-8">
          <h1 className="text-3xl font-bold mb-6">Firebase Setup Test</h1>

          <div className="space-y-4 mb-6">
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Use this page to verify your Firebase configuration is working correctly.
              </AlertDescription>
            </Alert>

            <div className="flex gap-4">
              <Button
                onClick={runTests}
                disabled={testing || seeding}
                className="flex-1"
              >
                {testing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Testing...
                  </>
                ) : (
                  'Run Tests'
                )}
              </Button>

              <Button
                onClick={runSeed}
                disabled={testing || seeding || !results?.config}
                variant="outline"
                className="flex-1"
              >
                {seeding ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Seeding...
                  </>
                ) : (
                  'Seed System Data'
                )}
              </Button>
            </div>
          </div>

          {results && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold mb-4">Test Results:</h2>

              {/* Configuration */}
              <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                {results.config ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600" />
                )}
                <div>
                  <p className="font-medium">Firebase Configuration</p>
                  <p className="text-sm text-gray-600">
                    {results.config ? 'Configured' : 'Not configured - update .env.local'}
                  </p>
                </div>
              </div>

              {/* Auth */}
              <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                {results.auth ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600" />
                )}
                <div>
                  <p className="font-medium">Firebase Authentication</p>
                  <p className="text-sm text-gray-600">
                    {results.auth ? 'Initialized' : 'Not initialized'}
                  </p>
                </div>
              </div>

              {/* Firestore */}
              <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                {results.firestore ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600" />
                )}
                <div>
                  <p className="font-medium">Firestore Database</p>
                  <p className="text-sm text-gray-600">
                    {results.firestore ? 'Initialized' : 'Not initialized'}
                  </p>
                </div>
              </div>

              {/* Seeding */}
              <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50">
                {results.seeded ? (
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-orange-600" />
                )}
                <div>
                  <p className="font-medium">System Data Seeded</p>
                  <p className="text-sm text-gray-600">
                    {results.seeded ? 'System seeded and ready' : 'Not seeded yet'}
                  </p>
                </div>
              </div>

              {/* Errors */}
              {results.errors.length > 0 && (
                <Alert variant="destructive" className="mt-4">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <p className="font-semibold mb-2">Issues found:</p>
                    <ul className="list-disc list-inside space-y-1">
                      {results.errors.map((error: string, i: number) => (
                        <li key={i} className="text-sm">{error}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {/* Success */}
              {results.config && results.auth && results.firestore && results.seeded && (
                <Alert className="border-green-500 bg-green-50 text-green-800">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  <AlertDescription>
                    <p className="font-semibold mb-2">🎉 All tests passed!</p>
                    <p className="text-sm">Your Firebase setup is working correctly.</p>
                    <p className="text-sm mt-2">You can login with:</p>
                    <ul className="text-sm list-disc list-inside mt-1">
                      <li>Developer: mrallanrass@gmail.com / 44081646g44</li>
                      <li>Demo Admin: demo@demoschool.com / demo123456</li>
                    </ul>
                  </AlertDescription>
                </Alert>
              )}
            </div>
          )}

          <div className="mt-8 pt-6 border-t">
            <h3 className="font-semibold mb-2">Setup Instructions:</h3>
            <ol className="text-sm space-y-2 list-decimal list-inside text-gray-600">
              <li>Update <code className="bg-gray-100 px-1 rounded">.env.local</code> with your Firebase credentials</li>
              <li>Restart the dev server: <code className="bg-gray-100 px-1 rounded">npm run dev</code></li>
              <li>Click "Run Tests" to verify configuration</li>
              <li>Click "Seed System Data" if not seeded</li>
              <li>Go to <a href="/" className="text-blue-600 hover:underline">login page</a> and sign in</li>
            </ol>
            <p className="text-sm text-gray-600 mt-4">
              See <code className="bg-gray-100 px-1 rounded">FIREBASE_SETUP.md</code> for detailed instructions.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
