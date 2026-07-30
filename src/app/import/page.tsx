'use client';

import { useState } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { collection, doc, writeBatch, query, getDocs } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { FileSpreadsheet, Loader2, CheckCircle2, AlertTriangle, Upload, XCircle, Info } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ImportReport {
  created: number;
  merged: number;
  transactions: number;
  skipped: { row: number; sheet: string; reason: string }[];
  warnings: string[];
}

export default function ImportPage() {
  const [isUploading, setIsUploading] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();

  const normalizeName = (name: string) => {
    if (!name) return "";
    return name.trim().replace(/\s+/g, '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setIsUploading(true);
    setReport(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = new Uint8Array(event.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array', cellDates: true });
        
        await processImport(workbook);
      } catch (error: any) {
        toast({ title: "Import Failed", description: error.message, variant: "destructive" });
        setIsUploading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const processImport = async (workbook: XLSX.WorkBook) => {
    if (!firestore || !user) return;

    const stats: ImportReport = { created: 0, merged: 0, transactions: 0, skipped: [], warnings: [] };
    
    // 1. Parse Sheets
    const customerSheet = workbook.Sheets["Customers"];
    const transactionSheet = workbook.Sheets["Transactions"];

    if (!customerSheet) {
      toast({ title: "Sheet Missing", description: "Could not find 'Customers' sheet.", variant: "destructive" });
      setIsUploading(false);
      return;
    }

    const rawCustomers = XLSX.utils.sheet_to_json(customerSheet, { header: 1 }) as any[][];
    const rawTransactions = transactionSheet ? (XLSX.utils.sheet_to_json(transactionSheet, { header: 1 }) as any[][]) : [];

    // Helper to find column index by name
    const findCol = (headers: string[], name: string) => {
      return headers.findIndex(h => h?.toString().toLowerCase().trim() === name.toLowerCase());
    };

    const cHeaders = (rawCustomers[0] || []).map(h => h?.toString().trim());
    const tHeaders = (rawTransactions[0] || []).map(h => h?.toString().trim());

    const cCols = {
      name: findCol(cHeaders, "Customer Name"),
      mobile: findCol(cHeaders, "Mobile Number"),
      address: findCol(cHeaders, "Address"),
      opening: findCol(cHeaders, "Opening Balance"),
      notes: findCol(cHeaders, "Notes")
    };

    const tCols = {
      name: findCol(tHeaders, "Customer Name"),
      date: findCol(tHeaders, "Date"),
      amountGiven: findCol(tHeaders, "Amount Given"),
      cashReceived: findCol(tHeaders, "Cash Received"),
      balance: findCol(tHeaders, "Balance")
    };

    // 2. Fetch existing customers from DB to build a map for merging
    const dbCustomersSnap = await getDocs(collection(firestore, 'customers'));
    const customerMap = new Map<string, any>(); // Key: Normalized Name
    
    dbCustomersSnap.forEach(docSnap => {
      const data = docSnap.data();
      customerMap.set(normalizeName(data.name), { ...data, id: docSnap.id, isExisting: true });
    });

    // 3. Process Customers Sheet (starting row 1)
    for (let i = 1; i < rawCustomers.length; i++) {
      const row = rawCustomers[i];
      const name = row[cCols.name]?.toString().trim();
      if (!name) {
        if (row.some(cell => cell !== null && cell !== "")) {
           stats.skipped.push({ row: i + 1, sheet: "Customers", reason: "Missing Customer Name" });
        }
        continue;
      }

      const normalized = normalizeName(name);
      const customerObj = {
        name,
        mobile: row[cCols.mobile]?.toString().trim() || "",
        address: row[cCols.address]?.toString().trim() || "",
        openingBalance: Number(row[cCols.opening]) || 0,
        notes: row[cCols.notes]?.toString().trim() || "",
        currentBalance: Number(row[cCols.opening]) || 0,
        totalReceived: 0,
        totalPending: 0,
        lastTransactionDate: null,
        transactions: [] as any[]
      };

      if (customerMap.has(normalized)) {
        const existing = customerMap.get(normalized);
        customerMap.set(normalized, { ...existing, ...customerObj, isExisting: true });
        stats.merged++;
      } else {
        customerMap.set(normalized, { ...customerObj, isExisting: false });
        stats.created++;
      }
    }

    // 4. Process Transactions Sheet
    for (let i = 1; i < rawTransactions.length; i++) {
      const row = rawTransactions[i];
      const name = row[tCols.name]?.toString().trim();
      if (!name) {
         if (row.some(cell => cell !== null && cell !== "")) {
            stats.skipped.push({ row: i + 1, sheet: "Transactions", reason: "Missing Customer Name" });
         }
         continue;
      }

      const normalized = normalizeName(name);
      const customer = customerMap.get(normalized);

      if (!customer) {
        stats.skipped.push({ row: i + 1, sheet: "Transactions", reason: `Customer '${name}' not found in Customers sheet` });
        continue;
      }

      const dateVal = row[tCols.date];
      if (!dateVal) {
        stats.skipped.push({ row: i + 1, sheet: "Transactions", reason: "Missing Date" });
        continue;
      }

      const amountGiven = Number(row[tCols.amountGiven]) || 0;
      const cashReceived = Number(row[tCols.cashReceived]) || 0;
      const balance = Number(row[tCols.balance]) || 0;

      customer.transactions.push({
        date: dateVal instanceof Date ? dateVal.toISOString() : new Date(dateVal).toISOString(),
        amountGiven,
        cashReceived,
        newBalance: balance,
        notes: "Imported from Excel"
      });
      stats.transactions++;
    }

    // 5. Commit to Firestore
    let batch = writeBatch(firestore);
    let batchCount = 0;

    for (const [key, customer] of customerMap.entries()) {
      // Recalculate
      const sortedTrans = [...customer.transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      const lastTrans = sortedTrans[sortedTrans.length - 1];
      
      const updatedCustomer = {
        creatorId: user.uid,
        name: customer.name,
        mobile: customer.mobile,
        address: customer.address,
        openingBalance: customer.openingBalance,
        currentBalance: lastTrans ? lastTrans.newBalance : customer.openingBalance,
        totalReceived: customer.transactions.reduce((sum: number, t: any) => sum + t.cashReceived, 0),
        totalPending: customer.openingBalance + customer.transactions.reduce((sum: number, t: any) => sum + (t.amountGiven - t.cashReceived), 0),
        lastTransactionDate: lastTrans ? lastTrans.date : null,
        notes: customer.notes,
        createdAt: new Date().toISOString()
      };

      const customerRef = customer.isExisting ? doc(firestore, 'customers', customer.id) : doc(collection(firestore, 'customers'));
      batch.set(customerRef, updatedCustomer, { merge: true });
      batchCount++;

      // Transactions
      for (const t of customer.transactions) {
        const transRef = doc(collection(firestore, 'customers', customerRef.id, 'transactions'));
        batch.set(transRef, {
          customerId: customerRef.id,
          type: 'ledger_entry',
          amountGiven: t.amountGiven,
          cashReceived: t.cashReceived,
          amount: 0,
          date: t.date,
          previousBalance: 0, // Not explicitly tracked in simple import row
          newBalance: t.newBalance,
          notes: t.notes
        });
        batchCount++;

        if (batchCount >= 400) {
          await batch.commit();
          batch = writeBatch(firestore);
          batchCount = 0;
        }
      }
    }

    if (batchCount > 0) await batch.commit();
    
    setReport(stats);
    toast({ title: "Import Complete", description: "Spreadsheet processed successfully." });
    setIsUploading(false);
  };

  return (
    <div className="container mx-auto py-12 px-4 max-w-4xl">
      <div className="text-center space-y-4 mb-8">
        <div className="inline-flex items-center justify-center p-3 rounded-full bg-primary/10 text-primary">
          <FileSpreadsheet className="h-8 w-8" />
        </div>
        <h1 className="text-4xl font-bold font-headline">Import Wholesale Ledger</h1>
        <p className="text-muted-foreground text-lg">
          Upload your Excel file containing 'Customers' and 'Transactions' sheets.
        </p>
      </div>

      <Card className="border-2 border-dashed border-primary/20 bg-card/50">
        <CardHeader className="text-center">
          <CardTitle>Select Workbook</CardTitle>
          <CardDescription>Header row must be Row 1. Duplicate names will be merged.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6 pb-12">
          <div className="relative group cursor-pointer">
            <input
              type="file"
              className="absolute inset-0 opacity-0 cursor-pointer z-10"
              onChange={handleFileUpload}
              accept=".xlsx, .xls, .csv"
              disabled={isUploading}
            />
            <div className="h-32 w-32 rounded-full bg-primary/5 flex items-center justify-center border-2 border-primary/20 group-hover:bg-primary/10 transition-colors">
              {isUploading ? <Loader2 className="h-12 w-12 animate-spin text-primary" /> : <Upload className="h-12 w-12 text-primary" />}
            </div>
          </div>
          <p className="text-sm font-medium text-muted-foreground">
            {isUploading ? 'Processing dual-sheet data...' : 'Click or drag Excel file to upload'}
          </p>
        </CardContent>
      </Card>

      {report && (
        <div className="mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-accent/5">
              <CardContent className="pt-6 text-center">
                <p className="text-xs text-muted-foreground uppercase font-bold">New Created</p>
                <p className="text-2xl font-bold text-accent">{report.created}</p>
              </CardContent>
            </Card>
            <Card className="bg-primary/5">
              <CardContent className="pt-6 text-center">
                <p className="text-xs text-muted-foreground uppercase font-bold">Merged</p>
                <p className="text-2xl font-bold text-primary">{report.merged}</p>
              </CardContent>
            </Card>
            <Card className="bg-secondary/5">
              <CardContent className="pt-6 text-center">
                <p className="text-xs text-muted-foreground uppercase font-bold">Transactions</p>
                <p className="text-2xl font-bold">{report.transactions}</p>
              </CardContent>
            </Card>
            <Card className="bg-destructive/5">
              <CardContent className="pt-6 text-center">
                <p className="text-xs text-muted-foreground uppercase font-bold">Skipped</p>
                <p className="text-2xl font-bold text-destructive">{report.skipped.length}</p>
              </CardContent>
            </Card>
          </div>

          {report.skipped.length > 0 && (
            <Card className="border-destructive/20">
              <CardHeader className="bg-destructive/5 pb-3">
                <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                  <XCircle className="h-4 w-4" /> Row Error Log
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-60 overflow-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="sticky top-0 bg-muted">
                      <tr>
                        <th className="px-4 py-2">Sheet</th>
                        <th className="px-4 py-2">Row #</th>
                        <th className="px-4 py-2">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {report.skipped.map((err, idx) => (
                        <tr key={idx} className="hover:bg-muted/30">
                          <td className="px-4 py-2 font-medium">{err.sheet}</td>
                          <td className="px-4 py-2">{err.row}</td>
                          <td className="px-4 py-2 text-destructive">{err.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="p-4 bg-muted/20 rounded-lg flex gap-3 items-start">
            <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p className="font-bold text-foreground">Import Logic Used:</p>
              <ul className="list-disc pl-5 mt-1 space-y-1">
                <li>Normalized customer names to merge variations like "A.S BAKERS" and "A. S. BAKERS".</li>
                <li>Calculated current balance from the latest transaction in the sheet.</li>
                <li>Consolidated legacy opening balances with the transaction history.</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
