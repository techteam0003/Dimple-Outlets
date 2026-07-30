'use client';

import { useState, useMemo } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Plus, 
  Search, 
  UserPlus, 
  ArrowRight, 
  Phone, 
  MapPin, 
  Clock,
  Filter,
  Users
} from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import type { Customer } from '@/types';

export default function CustomersPage() {
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'clear'>('all');
  const firestore = useFirestore();
  const { user } = useUser();

  const customersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    // BK User (Admin) sees all customers in the system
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

  return (
    <div className="container mx-auto py-8 px-4 space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-headline">Customer Management</h1>
          <p className="text-muted-foreground">Manage the entire database with full administrative access.</p>
        </div>
        <Button className="font-bold shadow-lg">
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
              <Card className="hover:shadow-md transition-shadow cursor-pointer overflow-hidden border-l-4 border-l-primary">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold">{customer.name}</h3>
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
                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        Last Activity: {customer.lastTransactionDate ? new Date(customer.lastTransactionDate).toLocaleDateString() : 'None'}
                      </div>
                      <ArrowRight className="h-4 w-4 text-primary" />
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
    </div>
  );
}