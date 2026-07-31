
'use client';

import { useMemo } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { FileText, Download, Printer, TrendingUp, AlertCircle, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import type { Customer } from '@/types';

export default function ReportsPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const router = useRouter();

  const customersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'customers'), orderBy('currentBalance', 'desc'));
  }, [firestore, user]);

  const { data: customers, isLoading } = useCollection<Customer>(customersQuery as any);

  const reportItems = [
    { 
      title: "Daily Collection", 
      description: "Summary of today's payments and charges.", 
      icon: TrendingUp,
      href: '/collection'
    },
    { 
      title: "Customer Outstanding", 
      description: "List of all customers with pending balances.", 
      icon: AlertCircle,
      href: '/customers?filter=pending'
    },
    { 
      title: "Inventory Analysis", 
      description: "AI-powered view of your sales patterns.", 
      icon: FileText,
      href: '/report'
    },
  ];

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline">Business Reports</h1>
          <p className="text-muted-foreground">Generate and export financial insights for your shop.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" /> Print All</Button>
          <Button><Download className="mr-2 h-4 w-4" /> Export CSV</Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {reportItems.map((report, i) => (
          <Card key={i} className="hover:border-primary transition-colors cursor-pointer group" onClick={() => router.push(report.href)}>
            <CardHeader>
              <report.icon className="h-8 w-8 text-primary mb-2" />
              <CardTitle>{report.title}</CardTitle>
              <CardDescription>{report.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button variant="secondary" className="w-full group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                View Report <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="shadow-premium">
        <CardHeader className="bg-muted/30 border-b">
          <CardTitle className="font-headline">Top Outstanding Balances</CardTitle>
          <CardDescription>Customers requiring immediate attention based on debt levels.</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[10px] text-muted-foreground uppercase bg-muted/50 font-black tracking-widest">
                <tr>
                  <th className="px-6 py-4">Customer Name</th>
                  <th className="px-6 py-4">Mobile</th>
                  <th className="px-6 py-4 text-right">Pending Amount</th>
                  <th className="px-6 py-4">Last Activity</th>
                  <th className="px-6 py-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {customers?.slice(0, 10).map((c) => (
                  <tr key={c.id} className="hover:bg-muted/20">
                    <td className="px-6 py-4 font-bold">{c.name}</td>
                    <td className="px-6 py-4">{c.mobile}</td>
                    <td className="px-6 py-4 text-right text-destructive font-black">₹{c.currentBalance.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-4 text-xs">{c.lastTransactionDate ? new Date(c.lastTransactionDate).toLocaleDateString() : 'N/A'}</td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="ghost" size="sm" onClick={() => router.push(`/customers/${c.id}`)}>Ledger</Button>
                    </td>
                  </tr>
                ))}
                {(!customers || customers.length === 0) && (
                  <tr>
                    <td colSpan={5} className="px-6 py-20 text-center text-muted-foreground">No data available for reports.</td>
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
