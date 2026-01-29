'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Printer, Save, CheckCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface SchoolSettings {
  printerSettings: {
    receiptPrinter: {
      enabled: boolean;
      name: string;
      connectionType: 'usb' | 'bluetooth' | 'network';
      ipAddress?: string;
      paperWidth: string;
    };
    a4Printer: {
      enabled: boolean;
      name: string;
      connectionType: 'usb' | 'bluetooth' | 'network';
      ipAddress?: string;
    };
  };
  schoolInfo: {
    name: string;
    email: string;
    phoneNumber: string;
    address: string;
  };
}

export default function SettingsPage() {
  const { userData } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [settings, setSettings] = useState<SchoolSettings>({
    printerSettings: {
      receiptPrinter: {
        enabled: false,
        name: '',
        connectionType: 'usb',
        paperWidth: '80mm',
      },
      a4Printer: {
        enabled: false,
        name: '',
        connectionType: 'usb',
      },
    },
    schoolInfo: {
      name: '',
      email: '',
      phoneNumber: '',
      address: '',
    },
  });

  useEffect(() => {
    fetchSettings();
  }, [userData?.schoolId]);

  const fetchSettings = async () => {
    if (!userData?.schoolId) return;

    setLoading(true);
    try {
      // Fetch school document
      const schoolDoc = await getDoc(doc(db, 'schools', userData.schoolId));

      if (schoolDoc.exists()) {
        const schoolData = schoolDoc.data();
        setSettings({
          printerSettings: schoolData.printerSettings || settings.printerSettings,
          schoolInfo: {
            name: schoolData.name || '',
            email: schoolData.email || '',
            phoneNumber: schoolData.phoneNumber || '',
            address: schoolData.address || '',
          },
        });
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
      setError('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!userData?.schoolId) {
      setError('School ID not found');
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const schoolRef = doc(db, 'schools', userData.schoolId);

      await setDoc(
        schoolRef,
        {
          ...settings.schoolInfo,
          printerSettings: settings.printerSettings,
          updatedAt: Timestamp.now(),
        },
        { merge: true }
      );

      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      console.error('Error saving settings:', err);
      setError(err.message || 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const testPrinter = (printerType: 'receipt' | 'a4') => {
    const message = `Testing ${printerType === 'receipt' ? 'Receipt' : 'A4'} Printer...`;
    alert(message + '\n\nThis will send a test print job to your configured printer.');

    // In a real implementation, this would send a test print job
    window.print();
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Settings</h1>
        <p className="text-muted-foreground">
          Manage school information and printer configuration
        </p>
      </div>

      {success && (
        <Alert className="mb-6 bg-green-50 border-green-200 text-green-800">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>Settings saved successfully!</AlertDescription>
        </Alert>
      )}

      {error && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="school" className="space-y-6">
        <TabsList>
          <TabsTrigger value="school">School Information</TabsTrigger>
          <TabsTrigger value="printers">Printer Settings</TabsTrigger>
        </TabsList>

        {/* School Information Tab */}
        <TabsContent value="school">
          <Card className="p-6">
            <h2 className="text-2xl font-bold text-foreground mb-6">
              School Information
            </h2>

            <div className="space-y-4 max-w-2xl">
              <div>
                <Label htmlFor="schoolName">School Name *</Label>
                <Input
                  id="schoolName"
                  value={settings.schoolInfo.name}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      schoolInfo: { ...settings.schoolInfo, name: e.target.value },
                    })
                  }
                  placeholder="Enter school name"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="schoolEmail">Email</Label>
                <Input
                  id="schoolEmail"
                  type="email"
                  value={settings.schoolInfo.email}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      schoolInfo: { ...settings.schoolInfo, email: e.target.value },
                    })
                  }
                  placeholder="school@example.com"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="schoolPhone">Phone Number</Label>
                <Input
                  id="schoolPhone"
                  value={settings.schoolInfo.phoneNumber}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      schoolInfo: { ...settings.schoolInfo, phoneNumber: e.target.value },
                    })
                  }
                  placeholder="+1234567890"
                  className="mt-2"
                />
              </div>

              <div>
                <Label htmlFor="schoolAddress">Address</Label>
                <Input
                  id="schoolAddress"
                  value={settings.schoolInfo.address}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      schoolInfo: { ...settings.schoolInfo, address: e.target.value },
                    })
                  }
                  placeholder="123 Main St, City, State"
                  className="mt-2"
                />
              </div>

              <Button
                onClick={handleSaveSettings}
                disabled={saving}
                className="mt-6 gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Information
                  </>
                )}
              </Button>
            </div>
          </Card>
        </TabsContent>

        {/* Printer Settings Tab */}
        <TabsContent value="printers">
          <div className="space-y-6">
            {/* Receipt Printer */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Receipt Printer</h2>
                  <p className="text-sm text-muted-foreground">
                    Configure printer for payment receipts (small paper format)
                  </p>
                </div>
                <Printer className="h-8 w-8 text-primary" />
              </div>

              <div className="space-y-4 max-w-2xl">
                <div className="flex items-center gap-4">
                  <input
                    type="checkbox"
                    id="receiptPrinterEnabled"
                    checked={settings.printerSettings.receiptPrinter.enabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        printerSettings: {
                          ...settings.printerSettings,
                          receiptPrinter: {
                            ...settings.printerSettings.receiptPrinter,
                            enabled: e.target.checked,
                          },
                        },
                      })
                    }
                    className="h-4 w-4"
                  />
                  <Label htmlFor="receiptPrinterEnabled">Enable Receipt Printer</Label>
                </div>

                {settings.printerSettings.receiptPrinter.enabled && (
                  <>
                    <div>
                      <Label htmlFor="receiptPrinterName">Printer Name</Label>
                      <Input
                        id="receiptPrinterName"
                        value={settings.printerSettings.receiptPrinter.name}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            printerSettings: {
                              ...settings.printerSettings,
                              receiptPrinter: {
                                ...settings.printerSettings.receiptPrinter,
                                name: e.target.value,
                              },
                            },
                          })
                        }
                        placeholder="e.g., Epson TM-T88, Star TSP100"
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="receiptConnectionType">Connection Type</Label>
                      <Select
                        value={settings.printerSettings.receiptPrinter.connectionType}
                        onValueChange={(value: any) =>
                          setSettings({
                            ...settings,
                            printerSettings: {
                              ...settings.printerSettings,
                              receiptPrinter: {
                                ...settings.printerSettings.receiptPrinter,
                                connectionType: value,
                              },
                            },
                          })
                        }
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="usb">USB Cable</SelectItem>
                          <SelectItem value="bluetooth">Bluetooth</SelectItem>
                          <SelectItem value="network">Network (IP Address)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {settings.printerSettings.receiptPrinter.connectionType === 'network' && (
                      <div>
                        <Label htmlFor="receiptPrinterIP">IP Address</Label>
                        <Input
                          id="receiptPrinterIP"
                          value={settings.printerSettings.receiptPrinter.ipAddress || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              printerSettings: {
                                ...settings.printerSettings,
                                receiptPrinter: {
                                  ...settings.printerSettings.receiptPrinter,
                                  ipAddress: e.target.value,
                                },
                              },
                            })
                          }
                          placeholder="192.168.1.100"
                          className="mt-2"
                        />
                      </div>
                    )}

                    <div>
                      <Label htmlFor="paperWidth">Paper Width</Label>
                      <Select
                        value={settings.printerSettings.receiptPrinter.paperWidth}
                        onValueChange={(value) =>
                          setSettings({
                            ...settings,
                            printerSettings: {
                              ...settings.printerSettings,
                              receiptPrinter: {
                                ...settings.printerSettings.receiptPrinter,
                                paperWidth: value,
                              },
                            },
                          })
                        }
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="58mm">58mm (2.3")</SelectItem>
                          <SelectItem value="80mm">80mm (3.1")</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <Button
                      variant="outline"
                      onClick={() => testPrinter('receipt')}
                      className="gap-2"
                    >
                      <Printer className="h-4 w-4" />
                      Test Receipt Printer
                    </Button>
                  </>
                )}
              </div>
            </Card>

            {/* A4 Printer */}
            <Card className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">A4 Document Printer</h2>
                  <p className="text-sm text-muted-foreground">
                    Configure printer for financial reports and documents
                  </p>
                </div>
                <Printer className="h-8 w-8 text-primary" />
              </div>

              <div className="space-y-4 max-w-2xl">
                <div className="flex items-center gap-4">
                  <input
                    type="checkbox"
                    id="a4PrinterEnabled"
                    checked={settings.printerSettings.a4Printer.enabled}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        printerSettings: {
                          ...settings.printerSettings,
                          a4Printer: {
                            ...settings.printerSettings.a4Printer,
                            enabled: e.target.checked,
                          },
                        },
                      })
                    }
                    className="h-4 w-4"
                  />
                  <Label htmlFor="a4PrinterEnabled">Enable A4 Printer</Label>
                </div>

                {settings.printerSettings.a4Printer.enabled && (
                  <>
                    <div>
                      <Label htmlFor="a4PrinterName">Printer Name</Label>
                      <Input
                        id="a4PrinterName"
                        value={settings.printerSettings.a4Printer.name}
                        onChange={(e) =>
                          setSettings({
                            ...settings,
                            printerSettings: {
                              ...settings.printerSettings,
                              a4Printer: {
                                ...settings.printerSettings.a4Printer,
                                name: e.target.value,
                              },
                            },
                          })
                        }
                        placeholder="e.g., HP LaserJet, Canon PIXMA"
                        className="mt-2"
                      />
                    </div>

                    <div>
                      <Label htmlFor="a4ConnectionType">Connection Type</Label>
                      <Select
                        value={settings.printerSettings.a4Printer.connectionType}
                        onValueChange={(value: any) =>
                          setSettings({
                            ...settings,
                            printerSettings: {
                              ...settings.printerSettings,
                              a4Printer: {
                                ...settings.printerSettings.a4Printer,
                                connectionType: value,
                              },
                            },
                          })
                        }
                      >
                        <SelectTrigger className="mt-2">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="usb">USB Cable</SelectItem>
                          <SelectItem value="bluetooth">Bluetooth</SelectItem>
                          <SelectItem value="network">Network (IP Address)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {settings.printerSettings.a4Printer.connectionType === 'network' && (
                      <div>
                        <Label htmlFor="a4PrinterIP">IP Address</Label>
                        <Input
                          id="a4PrinterIP"
                          value={settings.printerSettings.a4Printer.ipAddress || ''}
                          onChange={(e) =>
                            setSettings({
                              ...settings,
                              printerSettings: {
                                ...settings.printerSettings,
                                a4Printer: {
                                  ...settings.printerSettings.a4Printer,
                                  ipAddress: e.target.value,
                                },
                              },
                            })
                          }
                          placeholder="192.168.1.101"
                          className="mt-2"
                        />
                      </div>
                    )}

                    <Button
                      variant="outline"
                      onClick={() => testPrinter('a4')}
                      className="gap-2"
                    >
                      <Printer className="h-4 w-4" />
                      Test A4 Printer
                    </Button>
                  </>
                )}
              </div>
            </Card>

            <div className="flex justify-end">
              <Button onClick={handleSaveSettings} disabled={saving} className="gap-2">
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    Save Printer Settings
                  </>
                )}
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
