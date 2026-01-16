'use client';

import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { collection, query, where, orderBy, Query } from 'firebase/firestore';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { Sidebar, SidebarInset } from '@/components/ui/sidebar';
import FilterSidebar from '@/components/filter-sidebar';
import VehicleGrid from '@/components/vehicle-grid';
import type { Vehicle, VehicleFilters } from '@/types';
import { WithId } from '@/firebase/firestore/use-collection';

const getFilterOptions = (vehicles: WithId<Vehicle>[]) => {
  if (!vehicles || vehicles.length === 0) {
    return {
      makes: [],
      models: {},
      trims: {},
      provinces: [],
      bodyTypes: [],
      years: { min: new Date().getFullYear() - 10, max: new Date().getFullYear() },
      prices: { min: 0, max: 200000 },
      mileages: { min: 0, max: 300000 },
    };
  }

  const makes = [...new Set(vehicles.map(v => v.make))].sort();
  const modelsByMake: { [key: string]: string[] } = {};
  vehicles.forEach(v => {
    if (!modelsByMake[v.make]) {
      modelsByMake[v.make] = [];
    }
    if (!modelsByMake[v.make].includes(v.model)) {
      modelsByMake[v.make].push(v.model);
    }
  });
  Object.keys(modelsByMake).forEach(make => modelsByMake[make].sort());

  const trimsByModel: { [key: string]: string[] } = {};
  vehicles.forEach(v => {
    if (!trimsByModel[v.model]) {
      trimsByModel[v.model] = [];
    }
    if (!trimsByModel[v.model].includes(v.trim)) {
      trimsByModel[v.model].push(v.trim);
    }
  });
  Object.keys(trimsByModel).forEach(model => trimsByModel[model].sort());

  const provinces = [...new Set(vehicles.map(v => v.province))].sort();
  const bodyTypes = [...new Set(vehicles.map(v => v.body_type))].sort();

  const years = vehicles.map(v => v.year);
  const prices = vehicles.map(v => v.price);
  const mileages = vehicles.map(v => v.mileage);

  return {
    makes,
    models: modelsByMake,
    trims: trimsByModel,
    provinces,
    bodyTypes,
    years: { min: Math.min(...years), max: Math.max(...years) },
    prices: { min: Math.min(...prices), max: Math.max(...prices) },
    mileages: { min: Math.min(...mileages), max: Math.max(...mileages) },
  };
};

export default function InventoryPage() {
  const searchParams = useSearchParams();
  const firestore = useFirestore();

  const filters: VehicleFilters = {
    make: searchParams.get('make') || undefined,
    model: searchParams.get('model') || undefined,
    trim: searchParams.get('trim') || undefined,
    transmission: searchParams.get('transmission') || undefined,
    fuelType: searchParams.get('fuelType') || undefined,
    bodyType: searchParams.get('bodyType') || undefined,
    drivetrain: searchParams.get('drivetrain') || undefined,
    condition: searchParams.get('condition') || undefined,
    province: searchParams.get('province') || undefined,
    minYear: searchParams.get('minYear') || undefined,
    maxYear: searchParams.get('maxYear') || undefined,
    minPrice: searchParams.get('minPrice') || undefined,
    maxPrice: searchParams.get('maxPrice') || undefined,
    minMileage: searchParams.get('minMileage') || undefined,
    maxMileage: searchParams.get('maxMileage') || undefined,
    search: searchParams.get('search') || undefined,
    sortBy: searchParams.get('sortBy') || 'newest',
  };

  const vehiclesQuery = useMemoFirebase(() => {
    if (!firestore) return null;

    let q: Query = collection(firestore, 'vehicles');
    const queryConstraints = [];

    if (filters.make) queryConstraints.push(where('make', '==', filters.make));
    if (filters.model) queryConstraints.push(where('model', '==', filters.model));
    if (filters.trim) queryConstraints.push(where('trim', '==', filters.trim));
    if (filters.province) queryConstraints.push(where('province', '==', filters.province));
    if (filters.bodyType) queryConstraints.push(where('body_type', '==', filters.bodyType));
    if (filters.condition) queryConstraints.push(where('condition', '==', filters.condition));
    if (filters.transmission) queryConstraints.push(where('transmission', '==', filters.transmission));
    if (filters.fuelType) queryConstraints.push(where('fuel_type', '==', filters.fuelType));
    if (filters.drivetrain) queryConstraints.push(where('drivetrain', '==', filters.drivetrain));
    if (filters.minYear) queryConstraints.push(where('year', '>=', parseInt(filters.minYear)));
    if (filters.maxYear) queryConstraints.push(where('year', '<=', parseInt(filters.maxYear)));
    if (filters.minPrice) queryConstraints.push(where('price', '>=', parseInt(filters.minPrice)));
    if (filters.maxPrice) queryConstraints.push(where('price', '<=', parseInt(filters.maxPrice)));
    if (filters.minMileage) queryConstraints.push(where('mileage', '>=', parseInt(filters.minMileage)));
    if (filters.maxMileage) queryConstraints.push(where('mileage', '<=', parseInt(filters.maxMileage)));
    // Note: Firestore does not support case-insensitive search or partial string matching natively.
    // A more advanced search solution (like Algolia) would be needed for the 'search' filter.

    switch (filters.sortBy) {
        case 'price-asc':
            queryConstraints.push(orderBy('price', 'asc'));
            break;
        case 'price-desc':
            queryConstraints.push(orderBy('price', 'desc'));
            break;
        case 'mileage-asc':
            queryConstraints.push(orderBy('mileage', 'asc'));
            break;
        case 'year-desc':
            queryConstraints.push(orderBy('year', 'desc'));
            break;
        case 'newest':
        default:
            queryConstraints.push(orderBy('created_at', 'desc'));
            break;
    }

    return query(q, ...queryConstraints);
  }, [firestore, JSON.stringify(filters)]); // Deep dependency check

  const { data: vehicles, isLoading } = useCollection<Vehicle>(vehiclesQuery);
  const { data: allVehicles } = useCollection<Vehicle>(useMemoFirebase(() => firestore ? collection(firestore, 'vehicles') : null, [firestore]));

  const filterOptions = useMemo(() => getFilterOptions(allVehicles || []), [allVehicles]);

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex">
        <Sidebar className="w-full md:w-64 lg:w-72">
          <FilterSidebar
            makes={filterOptions.makes}
            models={filterOptions.models}
            trims={filterOptions.trims}
            provinces={filterOptions.provinces}
            bodyTypes={filterOptions.bodyTypes}
            yearRange={[filterOptions.years.min, filterOptions.years.max]}
            priceRange={[filterOptions.prices.min, filterOptions.prices.max]}
            mileageRange={[filterOptions.mileages.min, filterOptions.mileages.max]}
          />
        </Sidebar>
        <SidebarInset className="flex-1">
          <VehicleGrid vehicles={vehicles || []} totalVehicles={allVehicles?.length || 0} />
        </SidebarInset>
      </div>
    </div>
  );
}
