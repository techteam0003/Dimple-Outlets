
export type Customer = {
  id: string;
  creatorId: string;
  name: string;
  mobile: string;
  address: string;
  openingBalance: number;
  currentBalance: number;
  totalReceived: number;
  totalPending: number;
  totalCrates?: number;
  lastTransactionDate: string | null;
  notes: string;
  createdAt: string;
};

export type TransactionType = 'payment' | 'charge' | 'ledger_entry';

export type Transaction = {
  id: string;
  customerId: string;
  type: TransactionType;
  amount: number;
  amountGiven: number; // Charge/Debit
  cashReceived: number; // Payment/Credit
  crates?: number;
  billNumbers?: string;
  date: string;
  previousBalance: number;
  newBalance: number;
  notes: string;
};

export type DashboardStats = {
  totalCustomers: number;
  totalOutstanding: number;
  totalReceived: number;
  totalBusiness: number;
  todayCollection: number;
  todayPending: number;
  monthlyCollection: number;
  monthlyPending: number;
};
