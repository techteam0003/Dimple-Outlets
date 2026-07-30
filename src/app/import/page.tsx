
'use client';

import { useState } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { collection, doc, writeBatch, getDocs } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { FileSpreadsheet, Loader2, Upload, XCircle, Info, Table, CheckCircle2 } from 'lucide-react';
import * as XLSX from 'xlsx';

interface ImportReport {
  created: number;
  merged: number;
  transactions: number;
  skipped: { row: number; sheet: string; reason: string }[];
  warnings: string[];
  detectedHeaders: {
    customers: string[];
    transactions: string[];
  };
}

export default function ImportPage() {
  const [isUploading, setIsUploading] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();

  const normalizeName = (name: any) => {
    if (name === null || name === undefined) return "";
    const str = name.toString();
    // Normalize: remove all punctuation, remove all spaces, to lowercase
    return str.trim().replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  };

  const safeString = (val: any) => (val === null || val === undefined) ? "" : val.toString().trim();
  const safeNumber = (val: any) => {
    if (val === null || val === undefined) return 0;
    const num = Number(val);
    return isNaN(num) ? 0 : num;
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
        console.error("Import error:", error);
        toast({ title: "Import Failed", description: error.message, variant: "destructive" });
        setIsUploading(false);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const processImport = async (workbook: XLSX.WorkBook) => {
    if (!firestore || !user) return;

    const stats: ImportReport = { 
      created: 0, 
      merged: 0, 
      transactions: 0, 
      skipped: [], 
      warnings: [],
      detectedHeaders: { customers: [], transactions: [] }
    };
    
    const sheetNames = workbook.SheetNames;
    const customerSheetName = sheetNames.find(n => n.toLowerCase().trim() === "customers");
    const transactionSheetName = sheetNames.find(n => n.toLowerCase().trim() === "transactions");

    if (!customerSheetName) throw new Error("Sheet 'Customers' not found.");
    if (!transactionSheetName) throw new Error("Sheet 'Transactions' not found.");

    const customerSheet = workbook.Sheets[customerSheetName];
    const transactionSheet = workbook.Sheets[transactionSheetName];

    const rawCustomers = XLSX.utils.sheet_to_json(customerSheet, { header: 1 }) as any[][];
    const rawTransactions = XLSX.utils.sheet_to_json(transactionSheet, { header: 1 }) as any[][];

    if (rawCustomers.length === 0) throw new Error("'Customers' sheet is empty.");
    if (rawTransactions.length === 0) throw new Error("'Transactions' sheet is empty.");

    const cHeaders = (rawCustomers[0] || []).map(h => safeString(h));
    const tHeaders = (rawTransactions[0] || []).map(h => safeString(h));
    
    stats.detectedHeaders.customers = cHeaders;
    stats.detectedHeaders.transactions = tHeaders;

    const findCol = (headers: string[], name: string) => {
      const target = name.toLowerCase().trim();
      return headers.findIndex(h => h.toLowerCase().trim() === target);
    };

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

    if (cCols.name === -1) throw new Error("Column 'Customer Name' not found in Customers sheet.");
    if (tCols.name === -1) throw new Error("Column 'Customer Name' not found in Transactions sheet.");

    // Load existing customers to avoid duplicates
    const dbSnap = await getDocs(collection(firestore, 'customers'));
    const customerMap = new Map<string, any>(); 
    dbSnap.forEach(docSnap => {
      const data = docSnap.data();
      customerMap.set(normalizeName(data.name), { ...data, id: docSnap.id, isExisting: true, transactions: [] });
    });

    // 1. Process Customers
    for (let i = 1; i < rawCustomers.length; i++) {
      try {
        const row = rawCustomers[i];
        if (!row || row.length === 0) continue;
        const name = safeString(row[cCols.name]);
        if (!name) continue;

        const norm = normalizeName(name);
        const opening = safeNumber(row[cCols.opening]);
        
        const customerData = {
          name,
          mobile: safeString(row[cCols.mobile]),
          address: safeString(row[cCols.address]),
          openingBalance: opening,
          notes: safeString(row[cCols.notes]),
          currentBalance: opening,
          totalReceived: 0,
          totalPending: opening,
          lastTransactionDate: null,
          transactions: []
        };

        if (customerMap.has(norm)) {
          const existing = customerMap.get(norm);
          customerMap.set(norm, { ...existing, ...customerData, isExisting: true });
          stats.merged++;
        } else {
          customerMap.set(norm, { ...customerData, isExisting: false });
          stats.created++;
        }
      } catch (e: any) {
        stats.skipped.push({ row: i+1, sheet: "Customers", reason: e.message });
      }
    }

    // 2. Process Transactions
    for (let i = 1; i < rawTransactions.length; i++) {
      try {
        const row = rawTransactions[i];
        if (!row || row.length === 0) continue;
        const name = safeString(row[tCols.name]);
        if (!name) continue;

        const norm = normalizeName(name);
        const customer = customerMap.get(norm);
        if (!customer) {
            stats.skipped.push({ row: i+1, sheet: "Transactions", reason: `Customer '${name}' not found.` });
            continue;
        }

        const dateVal = row[tCols.date];
        const dateStr = dateVal instanceof Date ? dateVal.toISOString() : new Date(dateVal).toISOString();

        customer.transactions.push({
          date: dateStr,
          amountGiven: safeNumber(row[tCols.amountGiven]),
          cashReceived: safeNumber(row[tCols.cashReceived]),
          newBalance: safeNumber(row[tCols.balance]),
          notes: "Imported from Excel"
        });
        stats.transactions++;
      } catch (e: any) {
        stats.skipped.push({ row: i+1, sheet: "Transactions", reason: e.message });
      }
    }

    // 3. Batch Write
    let batch = writeBatch(firestore);
    let batchCount = 0;

    for (const [key, customer] of customerMap.entries()) {
      const sorted = [...customer.transactions].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      const last = sorted[sorted.length - 1];

      const update = {
        creatorId: user.uid,
        name: customer.name,
        mobile: customer.mobile,
        address: customer.address,
        openingBalance: customer.openingBalance,
        currentBalance: last ? last.newBalance : customer.openingBalance,
        totalReceived: customer.transactions.reduce((sum: number, t: any) => sum + t.cashReceived, 0),
        totalPending: customer.openingBalance + customer.transactions.reduce((sum: number, t: any) => sum + (t.amountGiven - t.cashReceived), 0),
        lastTransactionDate: last ? last.date : null,
        notes: customer.notes,
        createdAt: new Date().toISOString()
      };

      const cRef = customer.isExisting ? doc(firestore, 'customers', customer.id) : doc(collection(firestore, 'customers'));
      batch.set(cRef, update, { merge: true });
      batchCount++;

      for (const t of customer.transactions) {
        const tRef = doc(collection(firestore, 'customers', cRef.id, 'transactions'));
        batch.set(tRef, {
            customerId: cRef.id,
            type: 'ledger_entry',
            amountGiven: t.amountGiven,
            cashReceived: t.cashReceived,
            amount: 0,
            date: t.date,
            previousBalance: 0,
            newBalance: t.newBalance,
            notes: t.notes
        });
        batchCount++;
        if (batchCount >= 400) { await batch.commit(); batch = writeBatch(firestore); batchCount = 0; }
      }
      if (batchCount >= 400) { await batch.commit(); batch = writeBatch(firestore); batchCount = 0; }
    }

    if (batchCount > 0) await batch.commit();
    setReport(stats);
    toast({ title: "Import Complete", description: "DImple Outlets ledger has been updated." });
    setIsUploading(false);
  };

  return (
    <div className="container mx-auto py-12 px-4 max-w-4xl">
      <div className="text-center space-y-4 mb-8">
        <div className="inline-flex items-center justify-center p-4 rounded-2xl bg-primary/10 text-primary shadow-inner">
          <FileSpreadsheet className="h-10 w-10" />
        </div>
        <h1 className="text-4xl font-bold font-headline">Migrate Wholesale Data</h1>
        <p className="text-muted-foreground text-lg">
          Sync your DImple Outlets Excel ledger with our cloud database.
        </p>
      </div>

      <Card className="border-2 border-dashed border-primary/30 bg-card/50 overflow-hidden">
        <CardContent className="flex flex-col items-center gap-6 py-12">
          <div className="relative group">
            <input
              type="file"
              className="absolute inset-0 opacity-0 cursor-pointer z-10"
              onChange={handleFileUpload}
              accept=".xlsx, .xls"
              disabled={isUploading}
            />
            <div className="h-32 w-32 rounded-3xl bg-primary/5 flex items-center justify-center border-2 border-primary/20 group-hover:bg-primary/10 transition-all group-hover:scale-105">
              {isUploading ? <Loader2 className="h-12 w-12 animate-spin text-primary" /> : <Upload className="h-12 w-12 text-primary" />}
            </div>
          </div>
          <div className="text-center">
             <p className="text-sm font-bold uppercase tracking-widest text-primary mb-1">
                {isUploading ? 'Validating Records...' : 'Select Excel Workbook'}
             </p>
             <p className="text-xs text-muted-foreground">Supported: .xlsx, .xls (Sheets: Customers, Transactions)</p>
          </div>
        </CardContent>
      </Card>

      {report && (
        <div className="mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
             <ImportStatCard label="Created" value={report.created} color="text-primary" />
             <ImportStatCard label="Merged" value={report.merged} color="text-accent" />
             <ImportStatCard label="History" value={report.transactions} color="text-foreground" />
             <ImportStatCard label="Errors" value={report.skipped.length} color="text-destructive" />
          </div>

          <div className="grid md:grid-cols-2 gap-4">
             <HeaderListCard title="Customer Headers" headers={report.detectedHeaders.customers} />
             <HeaderListCard title="Transaction Headers" headers={report.detectedHeaders.transactions} />
          </div>

          {report.skipped.length > 0 && (
            <Card className="border-destructive/20 overflow-hidden">
              <CardHeader className="bg-destructive/5 py-3 border-b">
                <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                  <XCircle className="h-4 w-4" /> Import Conflict Log
                </CardTitle>
              </CardHeader>
              <div className="max-h-60 overflow-auto">
                  <table className="w-full text-[11px] text-left">
                    <thead className="bg-muted text-muted-foreground">
                      <tr>
                        <th className="px-4 py-2">Sheet</th>
                        <th className="px-4 py-2">Row</th>
                        <th className="px-4 py-2">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {report.skipped.map((err, idx) => (
                        <tr key={idx} className="hover:bg-muted/30">
                          <td className="px-4 py-2 font-bold">{err.sheet}</td>
                          <td className="px-4 py-2">#{err.row}</td>
                          <td className="px-4 py-2 text-destructive">{err.reason}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

function ImportStatCard({ label, value, color }: any) {
    return (
        <Card className="bg-card shadow-sm border-none">
            <CardContent className="pt-6 text-center">
                <p className="text-[10px] text-muted-foreground uppercase font-black tracking-tighter mb-1">{label}</p>
                <p className={`text-2xl font-bold ${color}`}>{value}</p>
            </CardContent>
        </Card>
    )
}

function HeaderListCard({ title, headers }: any) {
    return (
        <Card className="border-none shadow-sm">
            <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase text-muted-foreground flex items-center gap-2">
                    <Table className="h-3 w-3" /> {title}
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="flex flex-wrap gap-1">
                    {headers.map((h: string, i: number) => (
                        <span key={i} className="px-2 py-0.5 bg-muted rounded text-[10px] font-mono border">{h || "EMPTY"}</span>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
