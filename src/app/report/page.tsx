import { getAllVehicles } from "@/lib/data";
import InventoryReportClient from "@/components/inventory-report-client";
import { LineChart } from "lucide-react";

export default async function ReportPage() {
    const vehicles = await getAllVehicles();
    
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
                <InventoryReportClient vehicles={vehicles} />
             </div>
        </div>
    );
}
