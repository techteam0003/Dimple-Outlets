'use client';
import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { LayoutGrid, List, ArrowUpDown } from 'lucide-react';
import VehicleCard from './vehicle-card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Vehicle } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

type VehicleGridProps = {
  vehicles: Vehicle[];
  totalVehicles: number;
};

const sortOptions = [
    { value: 'newest', label: 'Newest Added' },
    { value: 'price-asc', label: 'Price: Low to High' },
    { value: 'price-desc', label: 'Price: High to Low' },
    { value: 'mileage-asc', label: 'Mileage: Low to High' },
    { value: 'year-desc', label: 'Year: New to Old' },
    { value: 'make', label: 'Make' },
];

function VehicleGridSkeleton() {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[...Array(6)].map((_, i) => (
                 <div key={i} className="flex flex-col space-y-3">
                    <Skeleton className="h-[225px] w-full rounded-xl" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-[250px]" />
                        <Skeleton className="h-4 w-[200px]" />
                    </div>
                </div>
            ))}
        </div>
    )
}


export default function VehicleGrid({ vehicles, totalVehicles }: VehicleGridProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [view, setView] = useState(searchParams.get('view') || 'grid');

  const handleSortChange = (value: string) => {
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set('sortBy', value);
    router.push(`${pathname}?${newParams.toString()}`);
  };

  const handleViewChange = (value: string) => {
    setView(value);
    const newParams = new URLSearchParams(searchParams.toString());
    newParams.set('view', value);
    router.push(`${pathname}?${newParams.toString()}`);
  };

  return (
    <div className="w-full">
      <div className="flex flex-col sm:flex-row items-center justify-between mb-6 gap-4">
        <p className="text-sm text-muted-foreground w-full sm:w-auto">
          Showing <span className="font-semibold text-foreground">{vehicles.length}</span> of <span className="font-semibold text-foreground">{totalVehicles}</span> vehicles
        </p>
        <div className="flex items-center gap-2 w-full sm:w-auto">
            <Select onValueChange={handleSortChange} defaultValue={searchParams.get('sortBy') || 'newest'}>
                <SelectTrigger className="w-full sm:w-[180px]">
                    <ArrowUpDown className="w-4 h-4 mr-2 text-muted-foreground" />
                    <SelectValue placeholder="Sort by" />
                </SelectTrigger>
                <SelectContent>
                    {sortOptions.map(opt => (
                        <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                </SelectContent>
            </Select>
            <Tabs defaultValue={view} onValueChange={handleViewChange}>
                <TabsList>
                    <TabsTrigger value="grid"><LayoutGrid className="h-4 w-4" /></TabsTrigger>
                    <TabsTrigger value="list"><List className="h-4 w-4" /></TabsTrigger>
                </TabsList>
            </Tabs>
        </div>
      </div>

      {vehicles.length > 0 ? (
        <div
          className={
            view === 'grid'
              ? 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6'
              : 'space-y-4'
          }
        >
          {vehicles.map((vehicle) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} view={view as 'grid' | 'list'} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16 border-dashed border-2 rounded-lg">
            <h3 className="text-xl font-semibold">No vehicles found</h3>
            <p className="text-muted-foreground mt-2">Try adjusting your filters to see more results.</p>
        </div>
      )}
    </div>
  );
}
