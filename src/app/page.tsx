import { Sidebar, SidebarInset } from '@/components/ui/sidebar';
import FilterSidebar from '@/components/filter-sidebar';
import VehicleGrid from '@/components/vehicle-grid';
import { getVehicles, getFilterOptions } from '@/lib/data';
import type { VehicleFilters } from '@/types';

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: VehicleFilters;
}) {
  const vehicles = await getVehicles(searchParams);
  const { makes, models, trims, provinces, bodyTypes, years, prices, mileages } = await getFilterOptions();

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex">
        <Sidebar className="w-full md:w-64 lg:w-72">
          <FilterSidebar
            makes={makes}
            models={models}
            trims={trims}
            provinces={provinces}
            bodyTypes={bodyTypes}
            yearRange={[years.min, years.max]}
            priceRange={[prices.min, prices.max]}
            mileageRange={[mileages.min, mileages.max]}
          />
        </Sidebar>
        <SidebarInset className="flex-1">
          <VehicleGrid vehicles={vehicles} totalVehicles={vehicles.length} />
        </SidebarInset>
      </div>
    </div>
  );
}
