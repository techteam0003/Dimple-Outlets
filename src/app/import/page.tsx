'use client';

import { useState } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { collection, doc, writeBatch, query, getDocs } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { FileSpreadsheet, Loader2, CheckCircle2, AlertTriangle, Upload, XCircle, Info, Table } from 'lucide-react';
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
    return str.trim().replace(/\s+/g, '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  };

  const safeString = (val: any) => {
    if (val === null || val === undefined) return "";
    return val.toString().trim();
  };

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
    reader.onerror = () => {
      toast({ title: "Read Error", description: "Failed to read the file.", variant: "destructive" });
      setIsUploading(false);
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
    
    // 1. Identify Sheets (Case-Insensitive)
    const sheetNames = workbook.SheetNames;
    const customerSheetName = sheetNames.find(n => n.toLowerCase().trim() === "customers");
    const transactionSheetName = sheetNames.find(n => n.toLowerCase().trim() === "transactions");

    if (!customerSheetName) {
      throw new Error("Sheet 'Customers' (case-insensitive) not found in uploaded file.");
    }
    if (!transactionSheetName) {
      throw new Error("Sheet 'Transactions' (case-insensitive) not found in uploaded file.");
    }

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

    // Helper to find column index safely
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

    // Validate Required Columns
    if (cCols.name === -1) throw new Error("Column 'Customer Name' not found in Customers sheet.");
    if (tCols.name === -1) throw new Error("Column 'Customer Name' not found in Transactions sheet.");
    if (tCols.date === -1) throw new Error("Column 'Date' not found in Transactions sheet.");

    // 2. Build Customer Map from DB
    const dbCustomersSnap = await getDocs(collection(firestore, 'customers'));
    const customerMap = new Map<string, any>(); 
    
    dbCustomersSnap.forEach(docSnap => {
      const data = docSnap.data();
      const norm = normalizeName(data.name);
      if (norm) {
        customerMap.set(norm, { ...data, id: docSnap.id, isExisting: true, transactions: [] });
      }
    });

    // 3. Process Customers Sheet
    for (let i = 1; i < rawCustomers.length; i++) {
      try {
        const row = rawCustomers[i];
        if (!row || row.length === 0) continue;

        const name = safeString(row[cCols.name]);
        if (!name) {
          const hasData = row.some(cell => cell !== null && cell !== undefined && cell !== "");
          if (hasData) stats.skipped.push({ row: i + 1, sheet: "Customers", reason: "Customer Name is blank" });
          continue;
        }

        const normalized = normalizeName(name);
        const openingBal = safeNumber(row[cCols.opening]);

        const customerData = {
          name,
          mobile: safeString(row[cCols.mobile]),
          address: safeString(row[cCols.address]),
          openingBalance: openingBal,
          notes: safeString(row[cCols.notes]),
          currentBalance: openingBal,
          totalReceived: 0,
          totalPending: openingBal,
          lastTransactionDate: null,
          transactions: []
        };

        if (customerMap.has(normalized)) {
          const existing = customerMap.get(normalized);
          customerMap.set(normalized, { ...existing, ...customerData, isExisting: true });
          stats.merged++;
        } else {
          customerMap.set(normalized, { ...customerData, isExisting: false });
          stats.created++;
        }
      } catch (err: any) {
        stats.skipped.push({ row: i + 1, sheet: "Customers", reason: `Row processing error: ${err.message}` });
      }
    }

    // 4. Process Transactions Sheet
    for (let i = 1; i < rawTransactions.length; i++) {
      try {
        const row = rawTransactions[i];
        if (!row || row.length === 0) continue;

        const name = safeString(row[tCols.name]);
        if (!name) {
          const hasData = row.some(cell => cell !== null && cell !== undefined && cell !== "");
          if (hasData) stats.skipped.push({ row: i + 1, sheet: "Transactions", reason: "Customer Name is blank" });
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
          stats.skipped.push({ row: i + 1, sheet: "Transactions", reason: "Date is missing" });
          continue;
        }

        const amountGiven = safeNumber(row[tCols.amountGiven]);
        const cashReceived = safeNumber(row[tCols.cashReceived]);
        const balance = safeNumber(row[tCols.balance]);

        customer.transactions.push({
          date: dateVal instanceof Date ? dateVal.toISOString() : new Date(dateVal).toISOString(),
          amountGiven,
          cashReceived,
          newBalance: balance,
          notes: "Imported from Excel"
        });
        stats.transactions++;
      } catch (err: any) {
        stats.skipped.push({ row: i + 1, sheet: "Transactions", reason: `Row processing error: ${err.message}` });
      }
    }

    // 5. Commit to Firestore
    let batch = writeBatch(firestore);
    let batchCount = 0;

    for (const [key, customer] of customerMap.entries()) {
      try {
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
          createdAt: customer.createdAt || new Date().toISOString()
        };

        const customerRef = customer.isExisting ? doc(firestore, 'customers', customer.id) : doc(collection(firestore, 'customers'));
        batch.set(customerRef, updatedCustomer, { merge: true });
        batchCount++;

        if (batchCount >= 400) {
          await batch.commit();
          batch = writeBatch(firestore);
          batchCount = 0;
        }

        for (const t of customer.transactions) {
          const transRef = doc(collection(firestore, 'customers', customerRef.id, 'transactions'));
          batch.set(transRef, {
            customerId: customerRef.id,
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

          if (batchCount >= 400) {
            await batch.commit();
            batch = writeBatch(firestore);
            batchCount = 0;
          }
        }
      } catch (err: any) {
        stats.warnings.push(`Failed to save customer '${customer.name}': ${err.message}`);
      }
    }

    if (batchCount > 0) await batch.commit();
    
    setReport(stats);
    toast({ title: "Import Complete", description: "Ledger updated successfully." });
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
          Upload your Excel file. Structure: Sheet 'Customers' and Sheet 'Transactions'.
        </p>
      </div>

      <Card className="border-2 border-dashed border-primary/20 bg-card/50">
        <CardHeader className="text-center">
          <CardTitle>Select Workbook</CardTitle>
          <CardDescription>Header row must be Row 1. The system will auto-detect columns.</CardDescription>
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
            {isUploading ? 'Validating and processing data...' : 'Click or drag Excel file to upload'}
          </p>
        </CardContent>
      </Card>

      {report && (
        <div className="mt-8 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="bg-accent/5">
              <CardContent className="pt-6 text-center">
                <p className="text-xs text-muted-foreground uppercase font-bold">New Customers</p>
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
                <p className="text-xs text-muted-foreground uppercase font-bold">Skipped Rows</p>
                <p className="text-2xl font-bold text-destructive">{report.skipped.length}</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
             <Card>
               <CardHeader className="pb-3">
                 <CardTitle className="text-sm flex items-center gap-2">
                   <Table className="h-4 w-4" /> Detected Headers: Customers
                 </CardTitle>
               </CardHeader>
               <CardContent>
                 <div className="flex flex-wrap gap-1">
                   {report.detectedHeaders.customers.map((h, i) => (
                     <span key={i} className="px-2 py-1 bg-muted rounded text-[10px] font-mono">{h || "(empty)"}</span>
                   ))}
                 </div>
               </CardContent>
             </Card>
             <Card>
               <CardHeader className="pb-3">
                 <CardTitle className="text-sm flex items-center gap-2">
                   <Table className="h-4 w-4" /> Detected Headers: Transactions
                 </CardTitle>
               </CardHeader>
               <CardContent>
                 <div className="flex flex-wrap gap-1">
                   {report.detectedHeaders.transactions.map((h, i) => (
                     <span key={i} className="px-2 py-1 bg-muted rounded text-[10px] font-mono">{h || "(empty)"}</span>
                   ))}
                 </div>
               </CardContent>
             </Card>
          </div>

          {report.skipped.length > 0 && (
            <Card className="border-destructive/20">
              <CardHeader className="bg-destructive/5 pb-3">
                <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                  <XCircle className="h-4 w-4" /> Row Failure Report
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="max-h-60 overflow-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="sticky top-0 bg-muted">
                      <tr>
                        <th className="px-4 py-2">Sheet</th>
                        <th className="px-4 py-2">Row #</th>
                        <th className="px-4 py-2">Exact Error Reason</th>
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

          <div className="p-4 bg-muted/20 rounded-lg flex gap-3 items-start border border-primary/10">
            <Info className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p className="font-bold text-foreground">Validation Safeguards Applied:</p>
              <ul className="list-disc pl-5 mt-1 space-y-1">
                <li>Case-insensitive sheet name matching (e.g., "CUSTOMERS" works as "Customers").</li>
                <li>Case-insensitive, whitespace-trimmed column matching.</li>
                <li>Individual row `try/catch` protection (one bad row won't stop the whole file).</li>
                <li>Name normalization for duplicates (merges "A.S Bakers" with "A. S. Bakers").</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
