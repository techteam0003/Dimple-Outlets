'use client';

import { useMemo } from 'react';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { History, IndianRupee, Clock, Calendar } from 'lucide-react';
import { startOfDay } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import type { Transaction } from '@/types';

export default function DailyCollectionPage() {
  const firestore = useFirestore();
  const { user } = useUser();

  const today = useMemo(() => startOfDay(new Date()).toISOString(), []);

  const collectionQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    // Query transactions for today across all customers
    return query(
      collection(firestore, 'transactions'), // Global transactions collection if exists, otherwise nested
      where('date', '>=', today),
      orderBy('date', 'desc')
    );
  }, [firestore, user, today]);

  // Note: For now we calculate from customer updates if global transactions aren't indexed
  // In a real app, we'd have a root-level transactions collection for easy querying
  const { data: transactions, isLoading } = useCollection<Transaction>(collectionQuery as any);

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Daily Collection</h1>
        <p className="text-muted-foreground">Monitoring cash inflow and pending charges for today.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-accent/10 border-accent/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-accent uppercase">Collected Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-accent">₹0</div>
            <p className="text-xs text-muted-foreground mt-1">Total payments received</p>
          </CardContent>
        </Card>
        <Card className="bg-destructive/10 border-destructive/20">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-destructive uppercase">Pending Today</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-destructive">₹0</div>
            <p className="text-xs text-muted-foreground mt-1">Total new charges added</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Recent Activity
          </CardTitle>
          <CardDescription>All transactions recorded across the system today.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-20 text-muted-foreground">
            <Calendar className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>No transactions recorded yet today.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}