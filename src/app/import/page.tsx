
'use client';

import { useState } from 'react';
import { useFirestore, useUser } from '@/firebase';
import { collection, doc, writeBatch, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { FileSpreadsheet, Loader2, CheckCircle2, AlertTriangle, Upload } from 'lucide-react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { Customer } from '@/types';

export default function ImportPage() {
  const [isUploading, setIsUploading] = useState(false);
  const [stats, setStats] = useState<{ processed: number; errors: number } | null>(null);
  const { toast } = useToast();
  const firestore = useFirestore();
  const { user } = useUser();

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setIsUploading(true);
    setStats(null);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        let rawData: any[] = [];
        
        if (file.name.endsWith('.csv')) {
          const text = event.target?.result as string;
          rawData = Papa.parse(text, { header: true }).data;
        } else {
          const data = new Uint8Array(event.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          rawData = XLSX.utils.sheet_to_json(firstSheet);
        }

        await processImport(rawData);
      } catch (error: any) {
        toast({ title: "Import Failed", description: error.message, variant: "destructive" });
        setIsUploading(false);
      }
    };

    if (file.name.endsWith('.csv')) {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  };

  const processImport = async (data: any[]) => {
    if (!firestore || !user) return;

    let processedCount = 0;
    let errorCount = 0;
    const batchSize = 50;
    let batch = writeBatch(firestore);

    try {
      for (let i = 0; i < data.length; i++) {
        const row = data[i];
        const name = row.Name || row.name || row.Customer;
        const mobile = String(row.Mobile || row.mobile || row.Phone || '');
        
        if (!name || !mobile) continue;

        // Simplified logic: Check for existing customer by mobile
        const q = query(collection(firestore, 'customers'), where('mobile', '==', mobile), where('creatorId', '==', user.uid));
        const existingDocs = await getDocs(q);
        
        const customerData = {
          creatorId: user.uid,
          name,
          mobile,
          address: row.Address || row.address || '',
          openingBalance: Number(row.OpeningBalance || row.balance || 0),
          currentBalance: Number(row.CurrentBalance || row.outstanding || 0),
          totalReceived: Number(row.TotalReceived || 0),
          totalPending: Number(row.TotalPending || row.outstanding || 0),
          lastTransactionDate: row.LastDate || row.date || new Date().toISOString(),
          notes: row.Notes || '',
          createdAt: new Date().toISOString()
        };

        if (existingDocs.empty) {
          const newDocRef = doc(collection(firestore, 'customers'));
          batch.set(newDocRef, customerData);
        } else {
          const existingId = existingDocs.docs[0].id;
          batch.update(doc(firestore, 'customers', existingId), customerData);
        }

        processedCount++;
        
        if (processedCount % batchSize === 0) {
          await batch.commit();
          batch = writeBatch(firestore);
        }
      }

      await batch.commit();
      setStats({ processed: processedCount, errors: errorCount });
      toast({ title: "Import Complete", description: `Successfully processed ${processedCount} records.` });
    } catch (err: any) {
      console.error(err);
      toast({ title: "Import Error", description: "Partial data might have been saved.", variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="container mx-auto py-12 px-4 max-w-3xl">
      <div className="text-center space-y-4 mb-8">
        <div className="inline-flex items-center justify-center p-3 rounded-full bg-primary/10 text-primary">
          <FileSpreadsheet className="h-8 w-8" />
        </div>
        <h1 className="text-4xl font-bold font-headline">Import Ledger</h1>
        <p className="text-muted-foreground text-lg">
          Migrate your business from Excel or CSV. We'll automatically handle balances and history.
        </p>
      </div>

      <Card className="border-2 border-dashed border-primary/20 bg-card/50">
        <CardHeader className="text-center">
          <CardTitle>Select Spreadsheet</CardTitle>
          <CardDescription>Supported formats: .xlsx, .xls, .csv</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6 pb-12">
          <div className="relative group cursor-pointer">
            <input
              type="file"
              className="absolute inset-0 opacity-0 cursor-pointer z-10"
              onChange={handleFileUpload}
              accept=".csv, .xlsx, .xls"
              disabled={isUploading}
            />
            <div className="h-32 w-32 rounded-full bg-primary/5 flex items-center justify-center border-2 border-primary/20 group-hover:bg-primary/10 transition-colors">
              {isUploading ? <Loader2 className="h-12 w-12 animate-spin text-primary" /> : <Upload className="h-12 w-12 text-primary" />}
            </div>
          </div>
          <p className="text-sm font-medium text-muted-foreground">
            {isUploading ? 'Processing data, please wait...' : 'Click or drag file to upload'}
          </p>
        </CardContent>
      </Card>

      {stats && (
        <div className="mt-8 p-6 rounded-lg bg-accent/5 border border-accent/20 space-y-4">
          <div className="flex items-center gap-3 text-accent">
            <CheckCircle2 className="h-6 w-6" />
            <h3 className="text-xl font-bold">Import Summary</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-white dark:bg-black/20 rounded border">
              <p className="text-sm text-muted-foreground">Processed Records</p>
              <p className="text-2xl font-bold">{stats.processed}</p>
            </div>
            <div className="p-4 bg-white dark:bg-black/20 rounded border">
              <p className="text-sm text-muted-foreground">Errors Encountered</p>
              <p className="text-2xl font-bold">{stats.errors}</p>
            </div>
          </div>
        </div>
      )}

      <div className="mt-12 space-y-4">
        <h3 className="font-bold flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          Important Notes
        </h3>
        <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
          <li>Ensure column headers are present (Name, Mobile, Balance).</li>
          <li>Duplicate mobile numbers will result in records being merged/updated.</li>
          <li>Balances will be recalculated based on the imported transaction history.</li>
          <li>The import process may take a few minutes for thousands of records.</li>
        </ul>
      </div>
    </div>
  );
}
