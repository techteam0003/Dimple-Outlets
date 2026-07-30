'use client';

import { useMemo, useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, collection, query, orderBy, addDoc, updateDoc, increment, deleteDoc, writeBatch, getDocs } from 'firebase/firestore';
import { useDoc, useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { 
  Phone, 
  MapPin, 
  ArrowLeft,
  Calendar,
  Printer,
  Share2,
  Plus,
  Minus,
  History,
  FileText,
  Pencil,
  Trash2,
  AlertTriangle
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type { Customer, Transaction } from '@/types';

export default function CustomerDetailPage() {
  const { id } = useParams();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();
  
  const [isAddingPayment, setIsAddingPayment] = useState(false);
  const [isAddingCharge, setIsAddingCharge] = useState(false);
  const [isEditingCustomer, setIsEditingCustomer] = useState(false);
  const [isDeletingCustomer, setIsDeletingCustomer] = useState(false);
  const [isDeletingTransaction, setIsDeletingTransaction] = useState<string | null>(null);
  
  const [amount, setAmount] = useState('');
  const [billNumbers, setBillNumbers] = useState('');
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
      const now = new Date().toISOString();
      
      const transRef = collection(firestore, 'customers', customer.id, 'transactions');
      await addDoc(transRef, {
        customerId: customer.id,
        type,
        amount: val,
        amountGiven: type === 'charge' ? val : 0,
        cashReceived: type === 'payment' ? val : 0,
        billNumbers,
        date: now,
        previousBalance: prevBal,
        newBalance: newBal,
        notes
      });

      await updateDoc(customerRef as any, {
        currentBalance: newBal,
        totalReceived: type === 'payment' ? increment(val) : increment(0),
        lastTransactionDate: now,
        totalPending: type === 'charge' ? increment(val) : increment(-val)
      });

      toast({ title: "Transaction Successful", description: `Recorded ${type} of ₹${val}.` });
      setAmount('');
      setBillNumbers('');
      setNotes('');
      setIsAddingPayment(false);
      setIsAddingCharge(false);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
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

  const handleDeleteCustomer = async () => {
    if (!firestore || !customer) return;
    try {
      // First delete all nested transactions
      const batch = writeBatch(firestore);
      const transSnap = await getDocs(collection(firestore, 'customers', customer.id, 'transactions'));
      transSnap.forEach((doc) => batch.delete(doc.ref));
      await batch.commit();

      // Then delete the customer
      await deleteDoc(customerRef as any);
      toast({ title: "Customer Deleted", description: `${customer.name} has been removed from records.` });
      router.push('/customers');
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  const handleDeleteTransaction = async (transactionId: string) => {
    if (!firestore || !customer) return;
    const trans = transactions?.find(t => t.id === transactionId);
    if (!trans) return;

    try {
      const batch = writeBatch(firestore);
      
      // Update customer balance totals
      const balanceAdj = trans.type === 'payment' ? trans.cashReceived : -trans.amountGiven;
      const receivedAdj = trans.type === 'payment' ? -trans.cashReceived : 0;
      const pendingAdj = trans.type === 'charge' ? -trans.amountGiven : trans.cashReceived;

      batch.update(customerRef as any, {
        currentBalance: increment(balanceAdj),
        totalReceived: increment(receivedAdj),
        totalPending: increment(pendingAdj)
      });

      // Delete the transaction
      const transDocRef = doc(firestore, 'customers', customer.id, 'transactions', transactionId);
      batch.delete(transDocRef);

      await batch.commit();
      toast({ title: "Transaction Deleted", description: "Ledger has been corrected." });
      setIsDeletingTransaction(null);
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

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="bg-primary text-primary-foreground border-none shadow-premium">
          <CardHeader className="pb-2">
            <CardTitle className="text-xs font-bold uppercase opacity-70 tracking-widest">Current Balance</CardTitle>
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
            <CardTitle className="text-xs font-bold uppercase text-muted-foreground tracking-widest">Opening Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">₹{customer.openingBalance.toLocaleString('en-IN')}</div>
            <p className="text-xs text-muted-foreground mt-1 font-medium">Initial debt amount</p>
          </CardContent>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <Button className="flex-1 h-14 text-lg font-bold bg-accent hover:bg-accent/90 shadow-lg" onClick={() => { setIsAddingPayment(true); setIsAddingCharge(false); }}>
          <Plus className="mr-2 h-6 w-6" /> Receive Payment
        </Button>
        <Button className="flex-1 h-14 text-lg font-bold bg-destructive hover:bg-destructive/90 shadow-lg" onClick={() => { setIsAddingCharge(true); setIsAddingPayment(false); }}>
          <Minus className="mr-2 h-6 w-6" /> Add New Charge
        </Button>
      </div>

      {(isAddingPayment || isAddingCharge) && (
        <Card className="border-2 border-primary shadow-2xl animate-in slide-in-from-top duration-300">
          <CardHeader>
            <CardTitle className="font-headline">Record {isAddingPayment ? 'Payment' : 'Charge'}</CardTitle>
            <CardDescription>Enter details below to update the ledger.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <Label className="font-bold">Amount (₹)</Label>
                <Input 
                  type="number" 
                  placeholder="0.00" 
                  value={amount} 
                  onChange={(e) => setAmount(e.target.value)}
                  className="h-12 text-lg"
                />
              </div>
              <div className="space-y-2">
                <Label className="font-bold">Bill Number(s)</Label>
                <Input 
                  placeholder="e.g. 101, 105" 
                  value={billNumbers} 
                  onChange={(e) => setBillNumbers(e.target.value)} 
                  className="h-12"
                />
                <p className="text-[10px] text-muted-foreground">Separate multiple bills with commas.</p>
              </div>
              <div className="space-y-2">
                <Label className="font-bold">Remarks / Notes</Label>
                <Input 
                  placeholder="e.g. Cash, Bank Transfer" 
                  value={notes} 
                  onChange={(e) => setNotes(e.target.value)}
                  className="h-12"
                />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-4">
              <Button variant="outline" onClick={() => { setIsAddingPayment(false); setIsAddingCharge(false); }}>Cancel</Button>
              <Button size="lg" className="font-bold px-8" onClick={() => handleTransaction(isAddingPayment ? 'payment' : 'charge')}>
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
                  <th className="px-6 py-4">Entry Type</th>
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
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => setIsDeletingTransaction(t.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
                {(!transactions || transactions.length === 0) && (
                  <tr>
                    <td colSpan={7} className="px-6 py-20 text-center text-muted-foreground">
                      <History className="h-12 w-12 mx-auto mb-4 opacity-10" />
                      No transaction records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Edit Customer Dialog */}
      <Dialog open={isEditingCustomer} onOpenChange={setIsEditingCustomer}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Customer Profile</DialogTitle>
            <DialogDescription>Update the basic contact and address details.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input value={editForm.name} onChange={(e) => setEditForm({...editForm, name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Mobile Number</Label>
              <Input value={editForm.mobile} onChange={(e) => setEditForm({...editForm, mobile: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Address</Label>
              <Input value={editForm.address} onChange={(e) => setEditForm({...editForm, address: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label>Internal Notes</Label>
              <Textarea value={editForm.notes} onChange={(e) => setEditForm({...editForm, notes: e.target.value})} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditingCustomer(false)}>Cancel</Button>
            <Button onClick={handleUpdateCustomer}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Customer Alert */}
      <AlertDialog open={isDeletingCustomer} onOpenChange={setIsDeletingCustomer}>
        <AlertDialogContent className="border-2 border-destructive">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Delete Customer Permanently?
            </AlertDialogTitle>
            <AlertDialogDescription>
              This action will remove <strong>{customer.name}</strong> and all associated transaction history. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep Account</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={handleDeleteCustomer}>
              Delete Everything
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Transaction Alert */}
      <AlertDialog open={!!isDeletingTransaction} onOpenChange={() => setIsDeletingTransaction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Transaction Entry?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove the entry from the ledger. The customer's current balance will be automatically adjusted to reflect this removal.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => isDeletingTransaction && handleDeleteTransaction(isDeletingTransaction)}>
              Delete Entry
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
