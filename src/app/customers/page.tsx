'use client';

import { useState, useMemo } from 'react';
import { collection, query, orderBy, doc, writeBatch } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Search, 
  UserPlus, 
  ArrowRight, 
  Phone, 
  MapPin, 
  Clock,
  Users,
  FileText
} from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Customer } from '@/types';

export default function CustomersPage() {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'clear'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  // New Customer Form State
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    mobile: '',
    address: '',
    openingBalance: '',
    billNumbers: '',
    notes: ''
  });

  const customersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'customers'), 
      orderBy('name', 'asc')
    );
  }, [firestore, user]);

  const { data: customers, isLoading } = useCollection<Customer>(customersQuery as any);

  const filteredCustomers = useMemo(() => {
    if (!customers) return [];
    return customers.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(search.toLowerCase()) || 
                           c.mobile.includes(search);
      const matchesStatus = filterStatus === 'all' ? true :
                            filterStatus === 'pending' ? c.currentBalance > 0 :
                            c.currentBalance <= 0;
      return matchesSearch && matchesStatus;
    });
  }, [customers, search, filterStatus]);

  const handleAddCustomer = async () => {
    if (!firestore || !user) return;
    if (!newCustomer.name || !newCustomer.mobile) {
      toast({ title: "Validation Error", description: "Name and Mobile are required.", variant: "destructive" });
      return;
    }

    try {
      const balance = Number(newCustomer.openingBalance) || 0;
      const now = new Date().toISOString();
      const batch = writeBatch(firestore);
      const customerRef = doc(collection(firestore, 'customers'));

      batch.set(customerRef, {
        creatorId: user.uid,
        name: newCustomer.name,
        mobile: newCustomer.mobile,
        address: newCustomer.address,
        openingBalance: balance,
        currentBalance: balance,
        totalReceived: 0,
        totalPending: balance,
        notes: newCustomer.notes,
        createdAt: now,
        lastTransactionDate: balance > 0 ? now : null
      });

      // If there's an opening balance, create the first transaction record
      if (balance > 0) {
        const transRef = doc(collection(firestore, 'customers', customerRef.id, 'transactions'));
        batch.set(transRef, {
          customerId: customerRef.id,
          type: 'charge',
          amount: balance,
          amountGiven: balance,
          cashReceived: 0,
          billNumbers: newCustomer.billNumbers || '',
          date: now,
          previousBalance: 0,
          newBalance: balance,
          notes: 'Opening Balance / Initial Entry'
        });
      }

      await batch.commit();

      toast({ title: "Success", description: `${newCustomer.name} added successfully!` });
      setIsAddModalOpen(false);
      setNewCustomer({ name: '', mobile: '', address: '', openingBalance: '', notes: '', billNumbers: '' });
      router.push(`/customers/${customerRef.id}`);
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline text-primary">Customer Management</h1>
          <p className="text-muted-foreground">Browse, search, and jump to individual customer ledgers.</p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)} className="font-bold shadow-lg bg-primary hover:bg-primary/90">
          <UserPlus className="mr-2 h-4 w-4" />
          Add New Customer
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end bg-card p-6 rounded-xl border shadow-sm">
        <div className="md:col-span-5 space-y-2">
          <Label className="text-xs uppercase font-bold text-muted-foreground tracking-wider">Search Records</Label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name or mobile..." 
              className="pl-9 h-11"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>
        
        <div className="md:col-span-4 space-y-2">
          <Label className="text-xs uppercase font-bold text-muted-foreground tracking-wider">Quick Jump to Name</Label>
          <Select onValueChange={(id) => router.push(`/customers/${id}`)}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select a Customer..." />
            </SelectTrigger>
            <SelectContent className="max-h-[300px]">
              {customers?.map((c) => (
                <SelectItem 
                  key={c.id} 
                  value={c.id}
                  className="focus:bg-primary/10 focus:text-primary transition-colors cursor-pointer"
                >
                  {c.name} {c.mobile ? `(${c.mobile})` : ''}
                </SelectItem>
              ))}
              {!isLoading && (!customers || customers.length === 0) && (
                <div className="p-2 text-sm text-muted-foreground text-center">No customers found</div>
              )}
            </SelectContent>
          </Select>
        </div>

        <div className="md:col-span-3 flex gap-2">
            <Button 
                variant={filterStatus === 'all' ? 'default' : 'outline'} 
                onClick={() => setFilterStatus('all')}
                className="flex-1 h-11"
            >
                All
            </Button>
            <Button 
                variant={filterStatus === 'pending' ? 'destructive' : 'outline'} 
                onClick={() => setFilterStatus('pending')}
                className="flex-1 h-11"
            >
                Pending
            </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="h-40 animate-pulse bg-muted/50 border-none" />
          ))}
        </div>
      ) : filteredCustomers.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCustomers.map((customer) => (
            <Link key={customer.id} href={`/customers/${customer.id}`}>
              <Card className="hover:shadow-lg transition-all cursor-pointer overflow-hidden border-l-4 border-l-primary group bg-card">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold group-hover:text-primary transition-colors">{customer.name}</h3>
                      <div className="flex items-center text-sm text-muted-foreground mt-1">
                        <Phone className="h-3 w-3 mr-1" />
                        {customer.mobile}
                      </div>
                    </div>
                    {customer.currentBalance > 0 ? (
                      <Badge variant="destructive" className="font-bold text-sm px-3">
                        ₹{customer.currentBalance.toLocaleString('en-IN')}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-accent/10 text-accent hover:bg-accent/20 border-accent/20 font-bold px-3">
                        Settled
                      </Badge>
                    )}
                  </div>
                  
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex items-center">
                      <MapPin className="h-3 w-3 mr-2 text-primary" />
                      <span className="truncate">{customer.address || 'No address provided'}</span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t mt-4">
                      <div className="flex items-center font-medium">
                        <Clock className="h-3 w-3 mr-1" />
                        Last: {customer.lastTransactionDate ? new Date(customer.lastTransactionDate).toLocaleDateString() : 'N/A'}
                      </div>
                      <ArrowRight className="h-4 w-4 text-primary transform group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 border-2 border-dashed rounded-xl bg-muted/20">
          <Users className="mx-auto h-12 w-12 text-muted-foreground opacity-20" />
          <h3 className="mt-4 text-lg font-medium text-muted-foreground">No matching customers</h3>
          <p className="text-sm text-muted-foreground">Try adjusting your filters or use the jump dropdown above.</p>
        </div>
      )}

      {/* Add Customer Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="font-headline text-2xl">Create Customer Profile</DialogTitle>
            <DialogDescription>Add a new customer and record their starting financial state.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name" className="font-bold">Full Name</Label>
                <Input id="name" placeholder="Customer Name" value={newCustomer.name} onChange={(e) => setNewCustomer({...newCustomer, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobile" className="font-bold">Mobile Number</Label>
                <Input id="mobile" placeholder="10-digit #" value={newCustomer.mobile} onChange={(e) => setNewCustomer({...newCustomer, mobile: e.target.value})} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address" className="font-bold">Business Address</Label>
              <Input id="address" placeholder="Market Area, Shop #" value={newCustomer.address} onChange={(e) => setNewCustomer({...newCustomer, address: e.target.value})} />
            </div>
            
            <div className="border-t pt-4 mt-2">
                <h4 className="text-xs font-black uppercase text-primary tracking-widest mb-4">Initial Transaction</h4>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label htmlFor="balance" className="font-bold">Opening Balance (₹)</Label>
                        <Input id="balance" type="number" placeholder="0" value={newCustomer.openingBalance} onChange={(e) => setNewCustomer({...newCustomer, openingBalance: e.target.value})} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="bills" className="font-bold">Bill Number(s)</Label>
                        <Input id="bills" placeholder="e.g. 101, 102" value={newCustomer.billNumbers} onChange={(e) => setNewCustomer({...newCustomer, billNumbers: e.target.value})} />
                    </div>
                </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes" className="font-bold">Internal Remarks</Label>
              <Textarea id="notes" placeholder="Any specific business terms or notes..." value={newCustomer.notes} onChange={(e) => setNewCustomer({...newCustomer, notes: e.target.value})} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button onClick={handleAddCustomer} className="bg-primary hover:bg-primary/90 font-bold px-6">
                Create & View Ledger
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}