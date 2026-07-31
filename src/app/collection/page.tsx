
'use client';

import { useMemo, useState } from 'react';
import { collection, query, where, orderBy, addDoc, updateDoc, increment, doc, writeBatch } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { History, IndianRupee, Clock, Calendar, Plus, Search, UserPlus, Box } from 'lucide-react';
import { startOfDay } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import type { Customer, Transaction } from '@/types';

export default function DailyCollectionPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [isNewCustomer, setIsNewCustomer] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    bill1: '',
    bill2: '',
    bill3: '',
    crates: '',
    cash: '',
    charge: '',
    notes: ''
  });

  const today = useMemo(() => startOfDay(new Date()).toISOString(), []);

  // Use collectionGroup in real-time if indexed, but for now we aggregate from customers
  const customersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'customers'), orderBy('name', 'asc'));
  }, [firestore, user]);

  const { data: customers } = useCollection<Customer>(customersQuery as any);

  const handleTransaction = async () => {
    if (!firestore || !user) return;
    setIsSubmitting(true);

    try {
      let targetCustomerId = selectedCustomerId;
      let targetCustomer = customers?.find(c => c.id === selectedCustomerId);

      const batch = writeBatch(firestore);

      // Handle New Customer Creation if needed
      if (isNewCustomer || !selectedCustomerId) {
        if (!formData.name || !formData.mobile) {
          throw new Error("Name and Mobile are required for new customers.");
        }
        const newCustRef = doc(collection(firestore, 'customers'));
        targetCustomerId = newCustRef.id;
        batch.set(newCustRef, {
          creatorId: user.uid,
          name: formData.name,
          mobile: formData.mobile,
          address: '',
          openingBalance: 0,
          currentBalance: 0,
          totalReceived: 0,
          totalPending: 0,
          totalCrates: 0,
          notes: 'Added from Daily Collection',
          createdAt: new Date().toISOString()
        });
        // Dummy target for balance calculation
        targetCustomer = { currentBalance: 0 } as any;
      }

      if (!targetCustomerId) throw new Error("Please select or create a customer.");

      const cash = Number(formData.cash) || 0;
      const charge = Number(formData.charge) || 0;
      const crates = Number(formData.crates) || 0;
      const bills = [formData.bill1, formData.bill2, formData.bill3].filter(b => b).join(', ');
      
      const prevBal = targetCustomer?.currentBalance || 0;
      const newBal = prevBal + charge - cash;

      const transRef = doc(collection(firestore, 'customers', targetCustomerId, 'transactions'));
      batch.set(transRef, {
        customerId: targetCustomerId,
        type: charge > 0 ? 'charge' : 'payment',
        amount: charge || cash,
        amountGiven: charge,
        cashReceived: cash,
        crates: crates,
        billNumbers: bills,
        date: new Date().toISOString(),
        previousBalance: prevBal,
        newBalance: newBal,
        notes: formData.notes || 'Daily Collection Entry'
      });

      batch.update(doc(firestore, 'customers', targetCustomerId), {
        currentBalance: newBal,
        totalReceived: increment(cash),
        totalPending: increment(charge - cash),
        totalCrates: increment(crates),
        lastTransactionDate: new Date().toISOString()
      });

      await batch.commit();
      
      toast({ title: "Success", description: "Transaction recorded successfully." });
      setIsModalOpen(false);
      resetForm();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setSelectedCustomerId('');
    setIsNewCustomer(false);
    setFormData({
      name: '',
      mobile: '',
      bill1: '',
      bill2: '',
      bill3: '',
      crates: '',
      cash: '',
      charge: '',
      notes: ''
    });
  };

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-headline">Daily Collection</h1>
          <p className="text-muted-foreground">Monitoring cash inflow and pending charges for today.</p>
        </div>
        <Button size="lg" className="font-bold shadow-premium" onClick={() => setIsModalOpen(true)}>
          <Plus className="mr-2 h-5 w-5" /> New Transaction
        </Button>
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

      {/* New Transaction Modal */}
      <Dialog open={isModalOpen} onOpenChange={(open) => { setIsModalOpen(open); if(!open) resetForm(); }}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-headline text-2xl">New Transaction</DialogTitle>
            <DialogDescription>Select a customer or add a new one to record a transaction.</DialogDescription>
          </DialogHeader>

          <div className="grid gap-6 py-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="font-bold">Customer Selection</Label>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="text-xs h-7" 
                  onClick={() => setIsNewCustomer(!isNewCustomer)}
                >
                  {isNewCustomer ? "Select Existing" : "Add New Customer"}
                </Button>
              </div>

              {!isNewCustomer ? (
                <Select value={selectedCustomerId} onValueChange={setSelectedCustomerId}>
                  <SelectTrigger className="h-12">
                    <SelectValue placeholder="Search & Select Customer..." />
                  </SelectTrigger>
                  <SelectContent className="max-h-[300px]">
                    {customers?.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name} ({c.mobile})</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <div className="grid grid-cols-2 gap-4 animate-in slide-in-from-top-2">
                   <div className="space-y-2">
                     <Label>Name</Label>
                     <Input placeholder="Full Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} />
                   </div>
                   <div className="space-y-2">
                     <Label>Mobile</Label>
                     <Input placeholder="Mobile #" value={formData.mobile} onChange={e => setFormData({...formData, mobile: e.target.value})} />
                   </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-4 border-t pt-4">
               <div className="space-y-2">
                 <Label className="text-xs uppercase text-muted-foreground font-black">Bill No. 1</Label>
                 <Input placeholder="101" value={formData.bill1} onChange={e => setFormData({...formData, bill1: e.target.value})} />
               </div>
               <div className="space-y-2">
                 <Label className="text-xs uppercase text-muted-foreground font-black">Bill No. 2</Label>
                 <Input placeholder="102" value={formData.bill2} onChange={e => setFormData({...formData, bill2: e.target.value})} />
               </div>
               <div className="space-y-2">
                 <Label className="text-xs uppercase text-muted-foreground font-black">Bill No. 3</Label>
                 <Input placeholder="103" value={formData.bill3} onChange={e => setFormData({...formData, bill3: e.target.value})} />
               </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
               <div className="space-y-2">
                 <Label className="font-bold flex items-center gap-1 text-primary"><Box className="h-3 w-3" /> No. of Crates</Label>
                 <Input type="number" placeholder="0" value={formData.crates} onChange={e => setFormData({...formData, crates: e.target.value})} />
               </div>
               <div className="space-y-2">
                 <Label className="font-bold text-accent">Cash (Payment)</Label>
                 <Input type="number" placeholder="₹0" value={formData.cash} onChange={e => setFormData({...formData, cash: e.target.value})} />
               </div>
               <div className="space-y-2">
                 <Label className="font-bold text-destructive">Goods Value (Charge)</Label>
                 <Input type="number" placeholder="₹0" value={formData.charge} onChange={e => setFormData({...formData, charge: e.target.value})} />
               </div>
            </div>

            <div className="space-y-2">
              <Label className="font-bold text-xs uppercase opacity-70">Internal Remarks</Label>
              <Input placeholder="e.g. Bank Transfer, Self Pickup" value={formData.notes} onChange={e => setFormData({...formData, notes: e.target.value})} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
            <Button className="px-8 font-bold" onClick={handleTransaction} disabled={isSubmitting}>
              {isSubmitting ? "Processing..." : "Record Transaction"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
