'use client';

import { useMemo } from 'react';
import { collection, query } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Users, 
  IndianRupee, 
  TrendingUp, 
  Calendar, 
  Clock,
  AlertCircle
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip as ChartTooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { startOfDay, startOfMonth } from 'date-fns';
import type { Customer } from '@/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function StatCard({ title, value, icon: Icon, description, variant = 'default' }: any) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{title}</CardTitle>
        <div className={`p-2 rounded-full ${variant === 'accent' ? 'bg-accent/10 text-accent' : 'bg-primary/10 text-primary'}`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">₹{value.toLocaleString('en-IN')}</div>
        <p className="text-xs text-muted-foreground mt-1">
          {description}
        </p>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const firestore = useFirestore();
  const { user, isUserLoading, userError } = useUser();

  const customersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'customers'));
  }, [firestore, user]);

  const { data: customers, error: collectionError, isLoading: isCollectionLoading } = useCollection<Customer>(customersQuery as any);

  const stats = useMemo(() => {
    if (!customers) return {
      totalCustomers: 0,
      totalOutstanding: 0,
      totalReceived: 0,
      totalBusiness: 0,
      todayCollection: 0,
      todayPending: 0,
      monthlyCollection: 0,
      monthlyPending: 0,
    };

    return customers.reduce((acc, c) => {
      acc.totalCustomers += 1;
      acc.totalOutstanding += (c.currentBalance || 0);
      acc.totalReceived += (c.totalReceived || 0);
      acc.totalBusiness += ((c.totalReceived || 0) + (c.currentBalance || 0));
      
      return acc;
    }, {
      totalCustomers: 0,
      totalOutstanding: 0,
      totalReceived: 0,
      totalBusiness: 0,
      todayCollection: 0, 
      todayPending: 0,  
      monthlyCollection: 0,
      monthlyPending: 0,
    });
  }, [customers]);

  const chartData = [
    { name: 'Mon', collection: 4000, pending: 2400 },
    { name: 'Tue', collection: 3000, pending: 1398 },
    { name: 'Wed', collection: 2000, pending: 9800 },
    { name: 'Thu', collection: 2780, pending: 3908 },
    { name: 'Fri', collection: 1890, pending: 4800 },
    { name: 'Sat', collection: 2390, pending: 3800 },
    { name: 'Sun', collection: 3490, pending: 4300 },
  ];

  if (isUserLoading || isCollectionLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Clock className="h-8 w-8 animate-spin text-primary mb-4" />
        <p className="text-muted-foreground font-medium text-lg">Loading Admin Ledger...</p>
      </div>
    );
  }

  if (collectionError) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Permission Error</AlertTitle>
          <AlertDescription>
            The system encountered a security permissions error while fetching data. 
            This usually happens during the initial setup. Please wait a moment and refresh the page.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Business Overview</h1>
        <p className="text-muted-foreground">Welcome back, BK. You have full administrative control.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Total Customers" 
          value={stats.totalCustomers} 
          icon={Users} 
          description="Active accounts in database" 
        />
        <StatCard 
          title="Total Outstanding" 
          value={stats.totalOutstanding} 
          icon={Clock} 
          description="Total pending from customers"
          variant="destructive"
        />
        <StatCard 
          title="Total Received" 
          value={stats.totalReceived} 
          icon={IndianRupee} 
          description="Total cash inflow to date"
          variant="accent"
        />
        <StatCard 
          title="Total Business" 
          value={stats.totalBusiness} 
          icon={TrendingUp} 
          description="Net business volume" 
        />
      </div>

      <div className="grid gap-4 md:grid-cols-7">
        <Card className="col-span-full lg:col-span-4">
          <CardHeader>
            <CardTitle>Collection Trend (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <ChartTooltip />
                <Bar dataKey="collection" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} name="Received" />
                <Bar dataKey="pending" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Pending" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="col-span-full lg:col-span-3">
          <CardHeader>
            <CardTitle>Cash Flow Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
             <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" />
                <YAxis />
                <ChartTooltip />
                <Line type="monotone" dataKey="collection" stroke="hsl(var(--primary))" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
