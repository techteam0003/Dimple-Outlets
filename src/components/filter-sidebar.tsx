'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

type FilterSidebarProps = {
  makes: string[];
  models: { [key: string]: string[] };
  trims: { [key: string]: string[] };
  provinces: string[];
  bodyTypes: string[];
  yearRange: [number, number];
  priceRange: [number, number];
  mileageRange: [number, number];
};

export default function FilterSidebar({
  makes,
  models,
  trims,
  provinces,
  bodyTypes,
  yearRange,
  priceRange,
  mileageRange,
}: FilterSidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const createQueryString = useCallback(
    (params: Record<string, string | number | null>) => {
      const newSearchParams = new URLSearchParams(searchParams.toString());
      Object.entries(params).forEach(([key, value]) => {
        if (value === null || value === '') {
          newSearchParams.delete(key);
        } else {
          newSearchParams.set(key, String(value));
        }
      });
      return newSearchParams.toString();
    },
    [searchParams]
  );

  const [selectedMake, setSelectedMake] = useState(searchParams.get('make') || '');
  const [selectedModel, setSelectedModel] = useState(searchParams.get('model') || '');
  const [currentSearch, setCurrentSearch] = useState(searchParams.get('search') || '');

  const [currentYearRange, setCurrentYearRange] = useState([
    Number(searchParams.get('minYear')) || yearRange[0],
    Number(searchParams.get('maxYear')) || yearRange[1],
  ]);
  const [currentPriceRange, setCurrentPriceRange] = useState([
    Number(searchParams.get('minPrice')) || priceRange[0],
    Number(searchParams.get('maxPrice')) || priceRange[1],
  ]);
  const [currentMileageRange, setCurrentMileageRange] = useState([
    Number(searchParams.get('minMileage')) || mileageRange[0],
    Number(searchParams.get('maxMileage')) || mileageRange[1],
  ]);
  
  const availableModels = useMemo(() => (selectedMake ? models[selectedMake] || [] : []), [selectedMake, models]);
  const availableTrims = useMemo(() => (selectedModel ? trims[selectedModel] || [] : []), [selectedModel, trims]);

  useEffect(() => {
    setSelectedMake(searchParams.get('make') || '');
    setSelectedModel(searchParams.get('model') || '');
    setCurrentSearch(searchParams.get('search') || '');
    setCurrentYearRange([Number(searchParams.get('minYear')) || yearRange[0], Number(searchParams.get('maxYear')) || yearRange[1]]);
    setCurrentPriceRange([Number(searchParams.get('minPrice')) || priceRange[0], Number(searchParams.get('maxPrice')) || priceRange[1]]);
    setCurrentMileageRange([Number(searchParams.get('minMileage')) || mileageRange[0], Number(searchParams.get('maxMileage')) || mileageRange[1]]);
  }, [searchParams, yearRange, priceRange, mileageRange]);


  const handleFilterChange = (key: string, value: string | null) => {
    const params: Record<string, string | null> = { [key]: value };
    if (key === 'make') {
      params['model'] = null;
      params['trim'] = null;
      setSelectedModel('');
    }
     if (key === 'model') {
      params['trim'] = null;
    }
    router.push(`${pathname}?${createQueryString(params)}`);
  };

  const handleApplyFilters = () => {
    router.push(`${pathname}?${createQueryString({
      search: currentSearch,
      minYear: currentYearRange[0] !== yearRange[0] ? currentYearRange[0] : null,
      maxYear: currentYearRange[1] !== yearRange[1] ? currentYearRange[1] : null,
      minPrice: currentPriceRange[0] !== priceRange[0] ? currentPriceRange[0] : null,
      maxPrice: currentPriceRange[1] !== priceRange[1] ? currentPriceRange[1] : null,
      minMileage: currentMileageRange[0] !== mileageRange[0] ? currentMileageRange[0] : null,
      maxMileage: currentMileageRange[1] !== mileageRange[1] ? currentMileageRange[1] : null,
    })}`);
  };

  const handleClearFilters = () => {
    router.push(pathname);
  };
  
  const transmissions = ['Automatic', 'Manual', 'CVT'];
  const fuelTypes = ['Gasoline', 'Diesel', 'Hybrid', 'Electric'];
  const drivetrains = ['FWD', 'RWD', 'AWD', '4WD'];
  const conditions = ['New', 'Used', 'Certified', 'Demo'];

  return (
    <div className="space-y-6 p-4 border-r h-full bg-card">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-headline font-semibold">Filters</h3>
        <Button variant="ghost" size="sm" onClick={handleClearFilters} className="text-muted-foreground">
            <X className="w-4 h-4 mr-2"/>
            Clear all
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search (Make, Model, VIN...)"
          className="pl-9"
          value={currentSearch}
          onChange={(e) => setCurrentSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
        />
      </div>

      <Accordion type="multiple" defaultValue={['make-model', 'price', 'year']} className="w-full">
        <AccordionItem value="make-model">
          <AccordionTrigger className="text-base font-semibold">Make & Model</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-4">
            <Select value={selectedMake} onValueChange={(v) => { setSelectedMake(v); handleFilterChange('make', v)}}>
              <SelectTrigger><SelectValue placeholder="Make" /></SelectTrigger>
              <SelectContent>{makes.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={selectedModel} onValueChange={(v) => { setSelectedModel(v); handleFilterChange('model', v)}} disabled={!selectedMake}>
              <SelectTrigger><SelectValue placeholder="Model" /></SelectTrigger>
              <SelectContent>{availableModels.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}</SelectContent>
            </Select>
            <Select onValueChange={(v) => handleFilterChange('trim', v)} defaultValue={searchParams.get('trim') || ''} disabled={!selectedModel}>
              <SelectTrigger><SelectValue placeholder="Trim" /></SelectTrigger>
              <SelectContent>{availableTrims.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="price">
          <AccordionTrigger className="text-base font-semibold">Price</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-4">
            <div className="text-sm text-muted-foreground flex justify-between">
              <span>{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(currentPriceRange[0])}</span>
              <span>{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(currentPriceRange[1])}</span>
            </div>
            <Slider
              min={priceRange[0]}
              max={priceRange[1]}
              step={1000}
              value={currentPriceRange}
              onValueChange={setCurrentPriceRange}
            />
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="year">
          <AccordionTrigger className="text-base font-semibold">Year</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-4">
            <div className="text-sm text-muted-foreground flex justify-between">
              <span>{currentYearRange[0]}</span>
              <span>{currentYearRange[1]}</span>
            </div>
            <Slider
              min={yearRange[0]}
              max={yearRange[1]}
              step={1}
              value={currentYearRange}
              onValueChange={setCurrentYearRange}
            />
          </AccordionContent>
        </AccordionItem>

        <AccordionItem value="mileage">
          <AccordionTrigger className="text-base font-semibold">Mileage</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-4">
             <div className="text-sm text-muted-foreground flex justify-between">
              <span>{new Intl.NumberFormat().format(currentMileageRange[0])} km</span>
              <span>{new Intl.NumberFormat().format(currentMileageRange[1])} km</span>
            </div>
            <Slider
              min={mileageRange[0]}
              max={mileageRange[1]}
              step={5000}
              value={currentMileageRange}
              onValueChange={setCurrentMileageRange}
            />
          </AccordionContent>
        </AccordionItem>
        
        <AccordionItem value="details">
          <AccordionTrigger className="text-base font-semibold">Details</AccordionTrigger>
          <AccordionContent className="space-y-4 pt-4">
            <Select onValueChange={(v) => handleFilterChange('transmission', v)} defaultValue={searchParams.get('transmission') || ''}>
              <SelectTrigger><SelectValue placeholder="Transmission" /></SelectTrigger>
              <SelectContent>{transmissions.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
            </Select>
            <Select onValueChange={(v) => handleFilterChange('fuelType', v)} defaultValue={searchParams.get('fuelType') || ''}>
              <SelectTrigger><SelectValue placeholder="Fuel Type" /></SelectTrigger>
              <SelectContent>{fuelTypes.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent>
            </Select>
            <Select onValueChange={(v) => handleFilterChange('bodyType', v)} defaultValue={searchParams.get('bodyType') || ''}>
              <SelectTrigger><SelectValue placeholder="Body Type" /></SelectTrigger>
              <SelectContent>{bodyTypes.map(b => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
            </Select>
            <Select onValueChange={(v) => handleFilterChange('drivetrain', v)} defaultValue={searchParams.get('drivetrain') || ''}>
              <SelectTrigger><SelectValue placeholder="Drivetrain" /></SelectTrigger>
              <SelectContent>{drivetrains.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}</SelectContent>
            </Select>
            <Select onValueChange={(v) => handleFilterChange('condition', v)} defaultValue={searchParams.get('condition') || ''}>
              <SelectTrigger><SelectValue placeholder="Condition" /></SelectTrigger>
              <SelectContent>{conditions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
            <Select onValueChange={(v) => handleFilterChange('province', v)} defaultValue={searchParams.get('province') || ''}>
              <SelectTrigger><SelectValue placeholder="Province" /></SelectTrigger>
              <SelectContent>{provinces.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
            </Select>
          </AccordionContent>
        </AccordionItem>
      </Accordion>

      <Button onClick={handleApplyFilters} className="w-full">
        <SlidersHorizontal className="w-4 h-4 mr-2" />
        Apply Filters
      </Button>
    </div>
  );
}
