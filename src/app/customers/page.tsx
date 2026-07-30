'use client';

import { useState, useMemo } from 'react';
import { collection, query, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
  X
} from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import type { Customer } from '@/types';

export default function CustomersPage() {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'clear'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();

  // New Customer Form State
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    mobile: '',
    address: '',
    openingBalance: '',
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
      await addDoc(collection(firestore, 'customers'), {
        creatorId: user.uid,
        name: newCustomer.name,
        mobile: newCustomer.mobile,
        address: newCustomer.address,
        openingBalance: balance,
        currentBalance: balance,
        totalReceived: 0,
        totalPending: balance,
        notes: newCustomer.notes,
        createdAt: new Date().toISOString(),
        lastTransactionDate: null
      });

      toast({ title: "Success", description: "Customer added successfully!" });
      setIsAddModalOpen(false);
      setNewCustomer({ name: '', mobile: '', address: '', openingBalance: '', notes: '' });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline">Customer Management</h1>
          <p className="text-muted-foreground">Manage the entire database with full administrative access.</p>
        </div>
        <Button onClick={() => setIsAddModalOpen(true)} className="font-bold shadow-lg">
          <UserPlus className="mr-2 h-4 w-4" />
          Add Customer
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by name or mobile number..." 
            className="pl-9 h-11"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
            <Button 
                variant={filterStatus === 'all' ? 'default' : 'outline'} 
                onClick={() => setFilterStatus('all')}
            >
                All
            </Button>
            <Button 
                variant={filterStatus === 'pending' ? 'destructive' : 'outline'} 
                onClick={() => setFilterStatus('pending')}
            >
                Outstanding
            </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Card key={i} className="h-40 animate-pulse bg-muted" />
          ))}
        </div>
      ) : filteredCustomers.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredCustomers.map((customer) => (
            <Link key={customer.id} href={`/customers/${customer.id}`}>
              <Card className="hover:shadow-md transition-shadow cursor-pointer overflow-hidden border-l-4 border-l-primary group">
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
                      <Badge variant="destructive" className="font-bold">
                        ₹{customer.currentBalance.toLocaleString('en-IN')}
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-accent/10 text-accent hover:bg-accent/20 border-accent/20">
                        Paid
                      </Badge>
                    )}
                  </div>
                  
                  <div className="space-y-2 text-sm text-muted-foreground">
                    <div className="flex items-center">
                      <MapPin className="h-3 w-3 mr-2" />
                      <span className="truncate">{customer.address || 'No address provided'}</span>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t mt-4">
                      <div className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        Last Activity: {customer.lastTransactionDate ? new Date(customer.lastTransactionDate).toLocaleDateString() : 'None'}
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
        <div className="text-center py-20 border-2 border-dashed rounded-lg bg-muted/20">
          <Users className="mx-auto h-12 w-12 text-muted-foreground opacity-20" />
          <h3 className="mt-4 text-lg font-medium text-muted-foreground">No customers found</h3>
          <p className="text-sm text-muted-foreground">Try adjusting your search or add a new customer.</p>
        </div>
      )}

      {/* Add Customer Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add New Customer</DialogTitle>
            <DialogDescription>Create a new customer profile. You can record initial outstanding balance here.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input id="name" placeholder="John Doe" value={newCustomer.name} onChange={(e) => setNewCustomer({...newCustomer, name: e.target.value})} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mobile">Mobile Number</Label>
                <Input id="mobile" placeholder="9876543210" value={newCustomer.mobile} onChange={(e) => setNewCustomer({...newCustomer, mobile: e.target.value})} />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="address">Address</Label>
              <Input id="address" placeholder="Main Market, Shop #24" value={newCustomer.address} onChange={(e) => setNewCustomer({...newCustomer, address: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="balance">Opening Balance (₹)</Label>
              <Input id="balance" type="number" placeholder="0" value={newCustomer.openingBalance} onChange={(e) => setNewCustomer({...newCustomer, openingBalance: e.target.value})} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Internal Notes</Label>
              <Textarea id="notes" placeholder="Any specific requirements or details..." value={newCustomer.notes} onChange={(e) => setNewCustomer({...newCustomer, notes: e.target.value})} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button onClick={handleAddCustomer}>Create Customer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}