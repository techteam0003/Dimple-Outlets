'use client';

import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, collection, query, orderBy, addDoc, updateDoc, increment } from 'firebase/firestore';
import { useDoc, useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { 
  Phone, 
  MapPin, 
  IndianRupee, 
  History, 
  Plus, 
  Minus, 
  ArrowLeft,
  Calendar,
  MoreVertical,
  Printer,
  Share2
} from 'lucide-react';
import type { Customer, Transaction } from '@/types';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  const [isAddingPayment, setIsAddingPayment] = useState(false);
  const [isAddingCharge, setIsAddingCharge] = useState(false);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');

  const customerRef = useMemoFirebase(() => id ? doc(firestore, 'customers', id as string) : null, [firestore, id]);
  const { data: customer, isLoading } = useDoc<Customer>(customerRef as any);

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore || !id) return null;
    return query(
      collection(firestore, 'customers', id as string, 'transactions'),
      orderBy('date', 'desc')
    );
  }, [firestore, id]);

  const { data: transactions } = useCollection<Transaction>(transactionsQuery as any);

  const handleTransaction = async (type: 'payment' | 'charge') => {
    if (!firestore || !customer || !amount) return;
    
    const val = Number(amount);
    if (isNaN(val) || val <= 0) {
        toast({ title: "Invalid Amount", description: "Please enter a valid positive number.", variant: "destructive" });
        return;
    }

    try {
      const prevBal = customer.currentBalance;
      const newBal = type === 'payment' ? prevBal - val : prevBal + val;
      
      const transRef = collection(firestore, 'customers', customer.id, 'transactions');
      await addDoc(transRef, {
        customerId: customer.id,
        type,
        amount: val,
        date: new Date().toISOString(),
        previousBalance: prevBal,
        newBalance: newBal,
        notes
      });

      await updateDoc(customerRef as any, {
        currentBalance: newBal,
        totalReceived: type === 'payment' ? increment(val) : increment(0),
        lastTransactionDate: new Date().toISOString()
      });

      toast({ title: "Transaction Successful", description: `Recorded ${type} of ₹${val}.` });
      setAmount('');
      setNotes('');
      setIsAddingPayment(false);
      setIsAddingCharge(false);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  if (isLoading) return <div className="p-8 text-center">Loading Ledger...</div>;
  if (!customer) return <div className="p-8 text-center">Customer not found.</div>;

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-6 w-6" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold font-headline">{customer.name}</h1>
          <div className="flex items-center gap-4 text-muted-foreground text-sm mt-1">
            <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {customer.mobile}</span>
            <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {customer.address || 'N/A'}</span>
          </div>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" size="icon"><Printer className="h-4 w-4" /></Button>
            <Button variant="outline" size="icon"><Share2 className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-primary text-primary-foreground">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium uppercase opacity-70">Current Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">₹{customer.currentBalance.toLocaleString('en-IN')}</div>
            <p className="text-xs opacity-70 mt-1">Due from customer</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium uppercase text-muted-foreground">Total Paid</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-accent">₹{customer.totalReceived.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1">Cash received to date</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium uppercase text-muted-foreground">Opening Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">₹{customer.openingBalance.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1">Balance at start</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex gap-4">
        <Button className="flex-1 h-12 text-lg font-bold bg-accent hover:bg-accent/90" onClick={() => setIsAddingPayment(true)}>
          <Plus className="mr-2" /> Receive Payment
        </Button>
        <Button className="flex-1 h-12 text-lg font-bold" variant="destructive" onClick={() => setIsAddingCharge(true)}>
          <Minus className="mr-2" /> Add Charge
        </Button>
      </div>

      {(isAddingPayment || isAddingCharge) && (
        <Card className="border-2 border-primary">
          <CardHeader>
            <CardTitle>Record {isAddingPayment ? 'Payment' : 'Charge'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Amount (₹)</Label>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)} 
                />
              </div>
              <div className="space-y-2">
                <Label>Notes / Remarks</Label>
                <Input 
                  placeholder="e.g. Cash, Bill #102" 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)} 
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => { setIsAddingPayment(false); setIsAddingCharge(false); }}>Cancel</Button>
              <Button onClick={() => handleTransaction(isAddingPayment ? 'payment' : 'charge')}>Save Transaction</Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Transaction Ledger</CardTitle>
            <CardDescription>Chronological history of all credits and debits.</CardDescription>
          </div>
          <History className="h-5 w-5 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Prev Bal</th>
                  <th className="px-4 py-3">New Bal</th>
                  <th className="px-4 py-3">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {transactions?.map((t) => (
                  <tr key={t.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 flex items-center gap-2">
                      <Calendar className="h-3 w-3" />
                      {new Date(t.date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      <Badge variant={t.type === 'payment' ? 'secondary' : 'destructive'} className="uppercase text-[10px]">
                        {t.type}
                      </Badge>
                    </td>
                    <td className={`px-4 py-3 font-bold ${t.type === 'payment' ? 'text-accent' : 'text-destructive'}`}>
                      {t.type === 'payment' ? '-' : '+'} ₹{t.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3">₹{t.previousBalance.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 font-bold">₹{t.newBalance.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-muted-foreground">{t.notes}</td>
                  </tr>
                ))}
                {(!transactions || transactions.length === 0) && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">No transactions found for this customer.</td>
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