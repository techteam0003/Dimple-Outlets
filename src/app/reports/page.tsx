'use client';

import { useMemo } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText, Download, Printer, TrendingUp, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Customer } from '@/types';

export default function ReportsPage() {
  const firestore = useFirestore();
  const { user } = useUser();

  const customersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'customers'), orderBy('currentBalance', 'desc'));
  }, [firestore, user]);

  const { data: customers, isLoading } = useCollection<Customer>(customersQuery as any);

  const reportItems = [
    { title: "Daily Collection", description: "Summary of today's payments and charges.", icon: TrendingUp },
    { title: "Customer Outstanding", description: "List of all customers with pending balances.", icon: AlertCircle },
    { title: "Monthly Business Summary", description: "Comprehensive view of sales and recoveries.", icon: FileText },
  ];

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-headline">Business Reports</h1>
          <p className="text-muted-foreground">Generate and export financial insights for your shop.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline"><Printer className="mr-2 h-4 w-4" /> Print All</Button>
          <Button><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {reportItems.map((report, i) => (
          <Card key={i} className="hover:border-primary transition-colors cursor-pointer">
            <CardHeader>
              <report.icon className="h-8 w-8 text-primary mb-2" />
              <CardTitle>{report.title}</CardTitle>
              <CardDescription>{report.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="secondary" className="w-full">View Report</Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top Outstanding Balances</CardTitle>
          <CardDescription>Customers requiring immediate attention.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
                <tr>
                  <th className="px-4 py-3">Customer Name</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Pending Amount</th>
                  <th className="px-4 py-3">Last Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {customers?.slice(0, 10).map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-medium">{c.name}</td>
                    <td className="px-4 py-3">{c.mobile}</td>
                    <td className="px-4 py-3 text-destructive font-bold">₹{c.currentBalance.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3">{c.lastTransactionDate ? new Date(c.lastTransactionDate).toLocaleDateString() : 'N/A'}</td>
                  </tr>
                ))}
                {(!customers || customers.length === 0) && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-muted-foreground">No data available for reports.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}