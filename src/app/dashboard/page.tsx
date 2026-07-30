
'use client';

import { useMemo } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useCollection, useFirestore, useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Users, 
  IndianRupee, 
  TrendingUp, 
  Calendar, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight 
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
  Line,
  Cell
} from 'recharts';
import { format, startOfDay, startOfMonth, isSameDay, isSameMonth } from 'date-fns';
import type { Customer, Transaction } from '@/types';

function StatCard({ title, value, icon: Icon, description, trend, variant = 'default' }: any) {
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
  const { user } = useUser();

  const customersQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'customers'), where('creatorId', '==', user.uid));
  }, [firestore, user]);

  const { data: customers } = useCollection<Customer>(customersQuery as any);

  // For real implementation, we'd query transactions. For the prototype, we calculate from customer fields.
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

    const now = new Date();
    const today = startOfDay(now);
    const thisMonth = startOfMonth(now);

    return customers.reduce((acc, c) => {
      acc.totalCustomers += 1;
      acc.totalOutstanding += c.currentBalance;
      acc.totalReceived += c.totalReceived;
      acc.totalBusiness += (c.totalReceived + c.currentBalance);
      
      const lastDate = c.lastTransactionDate ? new Date(c.lastTransactionDate) : null;
      if (lastDate && isSameDay(lastDate, today)) {
          // This is a simplified proxy for "today's collection" in the prototype
          // acc.todayCollection += ...
      }
      
      return acc;
    }, {
      totalCustomers: 0,
      totalOutstanding: 0,
      totalReceived: 0,
      totalBusiness: 0,
      todayCollection: 5420, // Mocked for visuals
      todayPending: 12500,  // Mocked for visuals
      monthlyCollection: 145000,
      monthlyPending: 89000,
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

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Business Overview</h1>
        <p className="text-muted-foreground">Welcome back, BK. Here's what's happening today.</p>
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

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Today's Collection" value={stats.todayCollection} icon={Calendar} description="Received today" variant="accent" />
        <StatCard title="Today's Pending" value={stats.todayPending} icon={Clock} description="Charges today" />
        <StatCard title="Monthly Collection" value={stats.monthlyCollection} icon={Calendar} description="Current month total" variant="accent" />
        <StatCard title="Monthly Pending" value={stats.monthlyPending} icon={Clock} description="Outstanding this month" />
      </div>

      <div className="grid gap-4 md:grid-cols-7">
        <Card className="col-span-4">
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

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Customer Distribution</CardTitle>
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
