'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TermForm } from '@/components/term-form';
import { TermList } from '@/components/term-list';

export default function TermsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Term Management</h1>
        <p className="text-muted-foreground">
          Manage academic terms and configure billing periods
        </p>
      </div>

      <Tabs defaultValue="create" className="space-y-4">
        <TabsList>
          <TabsTrigger value="create">Create Term</TabsTrigger>
          <TabsTrigger value="manage">Manage Terms</TabsTrigger>
        </TabsList>

        <TabsContent value="create" className="space-y-4">
          <TermForm />
        </TabsContent>

        <TabsContent value="manage" className="space-y-4">
          <TermList />
        </TabsContent>
      </Tabs>
    </div>
  );
}
