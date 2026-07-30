
'use client';

import { useMemo } from 'react';
import { collection, query } from 'firebase/firestore';
import { useCollection, useFirestore, useUser, useMemoFirebase } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { 
  Users, 
  IndianRupee, 
  TrendingUp, 
  Clock,
  AlertCircle,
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
  Line
} from 'recharts';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function StatCard({ title, value, icon: Icon, description, variant = 'default', trend }: any) {
  return (
    <Card className="overflow-hidden border-none shadow-md bg-card">
      <div className={`h-1 w-full ${variant === 'accent' ? 'bg-accent' : variant === 'destructive' ? 'bg-destructive' : 'bg-primary'}`} />
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-bold text-muted-foreground uppercase tracking-widest">{title}</CardTitle>
        <div className={`p-2 rounded-lg ${variant === 'accent' ? 'bg-accent/10 text-accent' : variant === 'destructive' ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'}`}>
          <Icon className="h-4 w-4" />
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex items-baseline gap-2">
            <div className="text-2xl font-bold">₹{value.toLocaleString('en-IN')}</div>
            {trend && (
                <div className={`flex items-center text-[10px] font-bold ${trend > 0 ? 'text-accent' : 'text-destructive'}`}>
                    {trend > 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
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

  const customersQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'customers'));
  }, [firestore, user]);

  const { data: customers, error: collectionError, isLoading: isCollectionLoading } = useCollection<any>(customersQuery as any);

  const stats = useMemo(() => {
    if (!customers) return {
      totalCustomers: 0,
      totalOutstanding: 0,
      totalReceived: 0,
      totalBusiness: 0,
    };

    return customers.reduce((acc: any, c: any) => {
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
        <Clock className="h-10 w-10 animate-spin text-primary mb-4 opacity-50" />
        <p className="text-muted-foreground font-headline font-bold text-lg animate-pulse">DImple Outlets Ledger Loading...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-8">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-4xl font-bold font-headline text-foreground">Business Intelligence</h1>
          <p className="text-muted-foreground mt-1">BK, here is the state of DImple Outlets wholesale ledger.</p>
        </div>
        <div className="hidden lg:block text-right">
             <div className="text-xs uppercase font-bold text-muted-foreground mb-1 tracking-tighter">System Status</div>
             <div className="flex items-center gap-2 text-accent font-bold"><div className="h-2 w-2 rounded-full bg-accent animate-pulse" /> Live Records Synchronized</div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard 
          title="Total Customers" 
          value={stats.totalCustomers} 
          icon={Users} 
          description="Active Wholesale Accounts" 
        />
        <StatCard 
          title="Total Outstanding" 
          value={stats.totalOutstanding} 
          icon={Clock} 
          description="Pending Credits from Clients"
          variant="destructive"
          trend={-2.4}
        />
        <StatCard 
          title="Total Received" 
          value={stats.totalReceived} 
          icon={IndianRupee} 
          description="Cash Liquidated to Date"
          variant="accent"
          trend={12.5}
        />
        <StatCard 
          title="Total Business" 
          value={stats.totalBusiness} 
          icon={TrendingUp} 
          description="Gross Ledger Volume" 
        />
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <Card className="col-span-full lg:col-span-8 shadow-md border-none">
          <CardHeader className="border-b bg-muted/20">
            <CardTitle className="text-lg font-headline">Weekly Collection Trend</CardTitle>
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
            <CardTitle className="text-lg font-headline">Cash Flow Volume</CardTitle>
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
