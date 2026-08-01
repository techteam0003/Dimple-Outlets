'use client';

import { useMemo, useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, collection, query, orderBy, addDoc, updateDoc, increment, deleteDoc, writeBatch } from 'firebase/firestore';
import { useDoc, useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { 
  Phone, 
  MapPin, 
  ArrowLeft,
  Calendar,
  Printer,
  Plus,
  Minus,
  History,
  FileText,
  Pencil,
  Trash2,
  Box,
  IndianRupee,
  ArrowRight
} from 'lucide-react';
import type { Customer, Transaction } from '@/types';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  
  const [isAddingTransaction, setIsAddingTransaction] = useState(false);
  const [isEditingCustomer, setIsEditingCustomer] = useState(false);
  const [isDeletingCustomer, setIsDeletingCustomer] = useState(false);
  
  const [totalAmount, setTotalAmount] = useState('');
  const [amountReceived, setAmountReceived] = useState('');
  const [billNumbers, setBillNumbers] = useState('');
  const [crates, setCrates] = useState('');
  const [notes, setNotes] = useState('');

  const [editForm, setEditForm] = useState({
    name: '',
    mobile: '',
    address: '',
    notes: ''
  });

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

  useEffect(() => {
    if (customer) {
      setEditForm({
        name: customer.name,
        mobile: customer.mobile,
        address: customer.address,
        notes: customer.notes || ''
      });
    }
  }, [customer]);

  const restBalance = customer?.currentBalance || 0;
  const todaysPending = useMemo(() => {
    const total = Number(totalAmount) || 0;
    const received = Number(amountReceived) || 0;
    return total - received;
  }, [totalAmount, amountReceived]);

  const finalBalance = useMemo(() => {
    return restBalance + todaysPending;
  }, [restBalance, todaysPending]);

  const handleTransaction = async () => {
    if (!firestore || !customer) return;
    
    const total = Number(totalAmount) || 0;
    const received = Number(amountReceived) || 0;
    const crateVal = Number(crates) || 0;

    try {
      const prevBal = customer.currentBalance;
      const now = new Date().toISOString();
      
      const transRef = collection(firestore, 'customers', customer.id, 'transactions');
      await addDoc(transRef, {
        customerId: customer.id,
        type: 'ledger_entry',
        amount: total || received,
        amountGiven: total,
        cashReceived: received,
        crates: crateVal,
        billNumbers,
        date: now,
        previousBalance: prevBal,
        newBalance: finalBalance,
        notes: notes || 'Ledger Entry'
      });

      await updateDoc(customerRef as any, {
        currentBalance: finalBalance,
        totalReceived: increment(received),
        lastTransactionDate: now,
        totalPending: increment(total - received),
        totalCrates: increment(crateVal)
      });

      toast({ title: "Transaction Successful", description: `Recorded entry for ₹${total}.` });
      resetForm();
      setIsAddingTransaction(false);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const resetForm = () => {
    setTotalAmount('');
    setAmountReceived('');
    setCrates('');
    setBillNumbers('');
    setNotes('');
  };

  const handleUpdateCustomer = async () => {
    if (!customerRef) return;
    try {
      await updateDoc(customerRef as any, editForm);
      toast({ title: "Success", description: "Customer profile updated." });
      setIsEditingCustomer(false);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  if (isLoading) return <div className="p-8 text-center">Loading Ledger...</div>;
  if (!customer) return <div className="p-8 text-center">Customer not found.</div>;

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center gap-4">
        <div className="flex items-center gap-4 flex-1">
          <Button variant="ghost" size="icon" onClick={() => router.push('/customers')}>
            <ArrowLeft className="h-6 w-6" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <h1 className="text-3xl font-bold font-headline">{customer.name}</h1>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => setIsEditingCustomer(true)}>
                <Pencil className="h-4 w-4" />
              </Button>
            </div>
            <div className="flex items-center gap-4 text-muted-foreground text-sm mt-1">
              <span className="flex items-center gap-1"><Phone className="h-3 w-3" /> {customer.mobile}</span>
              <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {customer.address || 'N/A'}</span>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4 mr-2" /> Print</Button>
            <Button variant="destructive" size="sm" onClick={() => setIsDeletingCustomer(true)}><Trash2 className="h-4 w-4 mr-2" /> Delete Profile</Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="bg-primary text-primary-foreground border-none shadow-premium">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase opacity-70 tracking-widest">Current Total Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">₹{customer.currentBalance.toLocaleString('en-IN')}</div>
            <p className="text-xs opacity-70 mt-1 font-medium">Net outstanding due</p>
          </CardContent>
        </Card>
        <Card className="shadow-premium border-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase text-muted-foreground tracking-widest">Total Paid</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-accent">₹{customer.totalReceived.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">Cash recovered to date</p>
          </CardContent>
        </Card>
        <Card className="shadow-premium border-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase text-muted-foreground tracking-widest">Crates Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold flex items-center gap-2">
              <Box className="h-6 w-6 text-primary" />
              {customer.totalCrates || 0}
            </div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">Net crates with customer</p>
          </CardContent>
        </Card>
        <Card className="shadow-premium border-none">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase text-muted-foreground tracking-widest">Initial Debt</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">₹{customer.openingBalance.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">Opening balance</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex">
        <Button className="w-full h-14 text-lg font-bold shadow-lg bg-primary hover:bg-primary/90" onClick={() => setIsAddingTransaction(!isAddingTransaction)}>
          <Plus className="mr-2 h-6 w-6" /> {isAddingTransaction ? 'Close Transaction Form' : 'New Transaction Entry'}
        </Button>
      </div>

      {isAddingTransaction && (
        <Card className="border-2 border-primary shadow-2xl animate-in slide-in-from-top duration-300">
          <CardHeader>
            <CardTitle className="font-headline">Add New Transaction</CardTitle>
            <CardDescription>Enter today's order details and payment to update the ledger.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="space-y-2">
                <Label className="font-bold flex items-center gap-1"><Box className="h-3 w-3 text-primary" /> Crates</Label>
                <Input 
                  type="number" 
                  placeholder="0" 
                  value={crates} 
                  onChange={(e) => setCrates(e.target.value)}
                  className="h-12"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">Total Amount (₹)</Label>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  value={totalAmount} 
                  onChange={(e) => setTotalAmount(e.target.value)}
                  className="h-12 text-lg"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold text-accent">Amount Received (₹)</Label>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  value={amountReceived} 
                  onChange={(e) => setAmountReceived(e.target.value)}
                  className="h-12 text-lg"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold text-destructive">Balance (Total)</Label>
                <Input 
                  type="number" 
                  readOnly
                  value={finalBalance}
                  className="h-12 text-lg bg-muted font-black text-destructive"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label className="font-bold">Bill Number(s)</Label>
                <Input 
                  placeholder="e.g. 101, 105" 
                  value={billNumbers} 
                  onChange={(e) => setBillNumbers(e.target.value)} 
                  className="h-12"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">Remarks</Label>
                <Input 
                  placeholder="Notes..." 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)}
                  className="h-12"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 space-y-2">
              <div className="flex justify-between text-[10px] text-muted-foreground uppercase font-black tracking-widest">
                <span>Calculation Logic</span>
                <span>Customer Debt Summary</span>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex flex-col text-sm">
                  <span className="text-muted-foreground">Rest Balance: <span className="text-foreground font-bold">₹{restBalance.toLocaleString('en-IN')}</span></span>
                  <span className="text-muted-foreground">Today's Pending: <span className="text-foreground font-bold">₹{todaysPending.toLocaleString('en-IN')}</span></span>
                </div>
                <div className="flex items-center gap-3">
                  <ArrowRight className="h-5 w-5 text-primary" />
                  <div className="text-right">
                    <span className="text-[10px] block text-muted-foreground font-bold uppercase">Final Ledger Balance</span>
                    <span className="text-2xl font-black text-destructive">₹{finalBalance.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={() => setIsAddingTransaction(false)}>Cancel</Button>
              <Button size="lg" className="font-bold px-8" onClick={handleTransaction}>
                Confirm Transaction
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="border-none shadow-premium overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between bg-muted/20 border-b">
          <div>
            <CardTitle className="font-headline text-xl">Transaction Ledger</CardTitle>
            <CardDescription>Complete financial history for this account.</CardDescription>
          </div>
          <History className="h-5 w-5 text-muted-foreground" />
        </CardHeader>
        <CardContent className="p-0">
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[10px] text-muted-foreground uppercase bg-muted/50 font-black tracking-widest">
                <tr>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Type</th>
                  <th className="px-6 py-4 text-center">Crates</th>
                  <th className="px-6 py-4 text-right">Debit (Charge)</th>
                  <th className="px-6 py-4 text-right">Credit (Payment)</th>
                  <th className="px-6 py-4 text-right">Running Balance</th>
                  <th className="px-6 py-4">Bill Details</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {transactions?.map((t) => (
                  <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 font-medium">
                        <Calendar className="h-3 w-3 text-muted-foreground" />
                        {new Date(t.date).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant={t.type === 'ledger_entry' ? 'outline' : t.type === 'payment' ? 'secondary' : 'destructive'} className="uppercase text-[9px] font-black">
                        {t.type.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {t.crates ? <span className="font-bold flex items-center justify-center gap-1"><Box className="h-3 w-3" /> {t.crates}</span> : '-'}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-destructive">
                      {t.amountGiven > 0 ? `₹${t.amountGiven.toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-accent">
                      {t.cashReceived > 0 ? `₹${t.cashReceived.toLocaleString('en-IN')}` : '-'}
                    </td>
                    <td className="px-6 py-4 font-bold text-right text-foreground">₹{t.newBalance.toLocaleString('en-IN')}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {t.billNumbers && (
                          <div className="flex items-center gap-1 text-[11px] font-mono text-primary bg-primary/5 px-2 py-0.5 rounded border border-primary/10 w-fit">
                            <FileText className="h-3 w-3" />
                            {t.billNumbers}
                          </div>
                        )}
                        <span className="text-xs text-muted-foreground truncate max-w-[150px]">{t.notes}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={async () => {
                         if(confirm("Are you sure you want to delete this transaction?")) {
                            const batch = writeBatch(firestore);
                            const tRef = doc(firestore, 'customers', customer.id, 'transactions', t.id);
                            batch.delete(tRef);
                            batch.update(doc(firestore, 'customers', customer.id), {
                               currentBalance: increment(-(t.amountGiven - t.cashReceived)),
                               totalReceived: increment(-t.cashReceived),
                               totalCrates: increment(-(t.crates || 0))
                            });
                            await batch.commit();
                            toast({ title: "Deleted", description: "Transaction removed and balance updated." });
                         }
                      }}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
