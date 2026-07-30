
'use client';

import { useMemo } from 'react';
import { collection, query, collectionGroup } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Users, 
  IndianRupee, 
  TrendingUp, 
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  CalendarDays,
  ReceiptText,
  Wallet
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
import { startOfDay, startOfMonth, isSameDay, isAfter } from 'date-fns';
import type { Customer, Transaction } from '@/types';

function StatCard({ title, value, icon: Icon, description, variant = 'default', trend }: any) {
  return (
    <Card className="overflow-hidden border-none shadow-md bg-card">
      <div className={`h-1 w-full ${variant === 'accent' ? 'bg-accent' : variant === 'destructive' ? 'bg-destructive' : variant === 'info' ? 'bg-primary' : 'bg-slate-400'}`} />
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{title}</CardTitle>
        <div className={`p-2 rounded-lg ${variant === 'accent' ? 'bg-accent/10 text-accent' : variant === 'destructive' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-2">
            <div className="text-2xl font-bold">₹{value.toLocaleString('en-IN')}</div>
            {trend !== undefined && (
                <div className={`flex items-center text-[10px] font-bold ${trend >= 0 ? 'text-accent' : 'text-destructive'}`}>
                    {trend >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                    {Math.abs(trend)}%
                </div>
            )}
        </div>
        <p className="text-xs text-muted-foreground mt-1 font-medium">
          {description}
        </p>
      </CardContent>
    </Card>
  );
}

export default function DashboardPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

  // Queries for aggregation
  const customersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'customers'));
  }, [firestore, user]);

  const transactionsQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    // Using collectionGroup to fetch all transactions across all customers
    return query(collectionGroup(firestore, 'transactions'));
  }, [firestore, user]);

  const { data: customers, isLoading: isCustLoading } = useCollection<Customer>(customersQuery as any);
  const { data: transactions, isLoading: isTransLoading } = useCollection<Transaction>(transactionsQuery as any);

  // Aggregated Stats
  const stats = useMemo(() => {
    if (!customers || !transactions) return {
      totalCustomers: 0,
      totalOutstanding: 0,
      totalReceived: 0,
      totalBusiness: 0,
      todayCollection: 0,
      todayPending: 0,
      monthlyCollection: 0,
      monthlyPending: 0
    };

    const today = startOfDay(new Date());
    const monthStart = startOfMonth(new Date());

    const cStats = customers.reduce((acc, c) => {
      acc.totalCustomers += 1;
      acc.totalOutstanding += (c.currentBalance || 0);
      acc.totalReceived += (c.totalReceived || 0);
      return acc;
    }, { totalCustomers: 0, totalOutstanding: 0, totalReceived: 0 });

    const tStats = transactions.reduce((acc, t) => {
      const tDate = new Date(t.date);
      const isToday = isSameDay(tDate, today);
      const isThisMonth = isAfter(tDate, monthStart);

      if (isToday) {
        acc.todayCollection += (t.cashReceived || 0);
        acc.todayPending += (t.amountGiven || 0);
      }

      if (isThisMonth) {
        acc.monthlyCollection += (t.cashReceived || 0);
        acc.monthlyPending += (t.amountGiven || 0);
      }

      return acc;
    }, { todayCollection: 0, todayPending: 0, monthlyCollection: 0, monthlyPending: 0 });

    return {
      ...cStats,
      ...tStats,
      totalBusiness: cStats.totalReceived + cStats.totalOutstanding
    };
  }, [customers, transactions]);

  const chartData = useMemo(() => {
    // Basic chart data - in real app would be grouped by day
    return [
        { name: 'Today', collection: stats.todayCollection, pending: stats.todayPending },
        { name: 'Month', collection: stats.monthlyCollection, pending: stats.monthlyPending },
    ];
  }, [stats]);

  if (isUserLoading || isCustLoading || isTransLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Clock className="h-10 w-10 animate-spin text-primary mb-4 opacity-50" />
        <p className="text-muted-foreground font-headline font-bold text-lg animate-pulse">DImple Outlets Ledger Loading...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-4xl font-bold font-headline text-foreground">Business Intelligence</h1>
          <p className="text-muted-foreground mt-1">BK, here is the state of DImple Outlets wholesale ledger.</p>
        </div>
        <div className="text-right">
             <div className="text-xs uppercase font-bold text-muted-foreground mb-1 tracking-tighter">System Status</div>
             <div className="flex items-center gap-2 text-accent font-bold"><div className="h-2 w-2 rounded-full bg-accent animate-pulse" /> Live Records Sync</div>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Total Customers" 
          value={stats.totalCustomers} 
          icon={Users} 
          description="Active Wholesale Accounts" 
          variant="info"
        />
        <StatCard 
          title="Total Outstanding" 
          value={stats.totalOutstanding} 
          icon={Clock} 
          description="Net Pending Amount"
          variant="destructive"
        />
        <StatCard 
          title="Today's Collection" 
          value={stats.todayCollection} 
          icon={IndianRupee} 
          description="Recovered Today"
          variant="accent"
        />
        <StatCard 
          title="Today's Pending" 
          value={stats.todayPending} 
          icon={ReceiptText} 
          description="New Charges Added Today" 
          variant="destructive"
        />
      </div>

      {/* Secondary Stats Row */}
      <div className="grid gap-4 md:grid-cols-3 items-stretch">
        <Card className="bg-white border-none shadow-sm flex flex-col justify-center py-2">
          <CardHeader className="py-2">
            <CardTitle className="text-[11px] font-black uppercase text-slate-500 flex items-center gap-2 tracking-wider">
              <CalendarDays className="h-4 w-4" /> Monthly Volume
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
            <div className="flex gap-12">
              <div>
                <p className="text-[10px] font-black text-accent uppercase tracking-tighter mb-1">Collected</p>
                <p className="text-2xl font-bold tracking-tight">₹{stats.monthlyCollection.toLocaleString('en-IN')}</p>
              </div>
              <div>
                <p className="text-[10px] font-black text-destructive uppercase tracking-tighter mb-1">Pending</p>
                <p className="text-2xl font-bold tracking-tight">₹{stats.monthlyPending.toLocaleString('en-IN')}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white border-none shadow-sm flex flex-col justify-center py-2">
          <CardHeader className="py-2">
            <CardTitle className="text-[11px] font-black uppercase text-slate-500 flex items-center gap-2 tracking-wider">
              <Wallet className="h-4 w-4" /> Historical Recovery
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
             <div>
                <p className="text-[10px] font-black text-primary uppercase tracking-tighter mb-1">Total Cash Liquidated</p>
                <p className="text-2xl font-bold tracking-tight">₹{stats.totalReceived.toLocaleString('en-IN')}</p>
              </div>
          </CardContent>
        </Card>

        <Card className="bg-primary text-primary-foreground border-none shadow-premium flex flex-col justify-center py-2 min-h-[120px]">
          <CardHeader className="py-2">
            <CardTitle className="text-[11px] font-black uppercase opacity-70 flex items-center gap-2 tracking-wider">
              <TrendingUp className="h-4 w-4" /> Gross Ledger Volume
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-4">
             <p className="text-3xl font-bold tracking-tight">₹{stats.totalBusiness.toLocaleString('en-IN')}</p>
             <p className="text-[10px] opacity-70 font-bold uppercase mt-1">Combined Paid + Outstanding</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Section */}
      <div className="grid gap-6 md:grid-cols-12">
        <Card className="col-span-full lg:col-span-8 shadow-md border-none">
          <CardHeader className="border-b bg-muted/20">
            <CardTitle className="text-lg font-headline">Collection vs Pending (Today & Month)</CardTitle>
          </CardHeader>
          <CardContent className="h-[350px] pt-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.2} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} className="text-[10px] font-bold" />
                <YAxis axisLine={false} tickLine={false} className="text-[10px] font-bold" />
                <ChartTooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                <Bar dataKey="collection" fill="hsl(var(--accent))" radius={[4, 4, 0, 0]} name="Recovered (₹)" />
                <Bar dataKey="pending" fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} name="Added Charges (₹)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="col-span-full lg:col-span-4 shadow-md border-none">
          <CardHeader className="border-b bg-muted/20">
            <CardTitle className="text-lg font-headline">Business Growth</CardTitle>
          </CardHeader>
          <CardContent className="h-[350px] pt-6">
             <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} strokeOpacity={0.2} />
                <XAxis dataKey="name" axisLine={false} tickLine={false} className="text-[10px] font-bold" />
                <YAxis axisLine={false} tickLine={false} className="text-[10px] font-bold" />
                <ChartTooltip />
                <Line type="monotone" dataKey="collection" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 4, fill: 'hsl(var(--primary))' }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
