'use client';

import { collection } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import InventoryReportClient from "@/components/inventory-report-client";
import { LineChart, Loader2 } from "lucide-react";
import type { Vehicle } from '@/types';

export default function ReportPage() {
    const firestore = useFirestore();
    
    // Memoize the query for all vehicles in the inventory
    const vehiclesQuery = useMemoFirebase(() => {
        if (!firestore) return null;
        return collection(firestore, 'vehicles');
    }, [firestore]);

    const { data: vehicles, isLoading } = useCollection<Vehicle>(vehiclesQuery);
    
    return (
        <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
             <div className="max-w-4xl mx-auto">
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                        <LineChart className="w-8 h-8 text-primary" />
                    </div>
                    <h1 className="text-3xl font-headline font-bold tracking-tight sm:text-4xl">
                        Inventory Analysis Report
                    </h1>
                    <p className="mt-2 text-lg text-muted-foreground">
                        Leverage AI to uncover sales patterns and optimize your vehicle inventory.
                    </p>
                </div>
                
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-12 border rounded-lg bg-card">
                        <Loader2 className="h-8 w-8 animate-spin text-primary mb-4" />
                        <p className="text-muted-foreground">Loading inventory data...</p>
                    </div>
                ) : (
                    <InventoryReportClient vehicles={vehicles || []} />
                )}
             </div>
        </div>
    );
}
