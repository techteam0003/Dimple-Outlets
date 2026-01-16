'use client';

import { useState, useRef, FormEvent, useEffect, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { FileUp, FilePlus2, ListPlus, Loader2, File as FileIcon, X, ExternalLink } from 'lucide-react';
import Papa from 'papaparse';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Vehicle } from '@/types';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Sidebar, SidebarInset } from '@/components/ui/sidebar';
import FilterSidebar from '@/components/filter-sidebar';


type LocalVehicle = Omit<Vehicle, 'id' | 'creatorId'>;

type UploadStatus = 'idle' | 'parsing' | 'success' | 'error';

const getFilterOptions = (vehicles: LocalVehicle[]) => {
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
    if (v.trim && !trimsByModel[v.model].includes(v.trim)) {
      trimsByModel[v.model].push(v.trim);
    }
  });
  Object.keys(trimsByModel).forEach(model => trimsByModel[model].sort());

  const provinces = [...new Set(vehicles.map(v => v.province))].sort();
  const bodyTypes = [...new Set(vehicles.map(v => v.body_type))].sort();

  const years = vehicles.map(v => v.year).filter(Boolean);
  const prices = vehicles.map(v => v.price).filter(Boolean);
  const mileages = vehicles.map(v => v.mileage).filter(Boolean);

  return {
    makes,
    models: modelsByMake,
    trims: trimsByModel,
    provinces,
    bodyTypes,
    years: { min: years.length ? Math.min(...years) : 0, max: years.length ? Math.max(...years) : 0 },
    prices: { min: prices.length ? Math.min(...prices) : 0, max: prices.length ? Math.max(...prices) : 0 },
    mileages: { min: mileages.length ? Math.min(...mileages) : 0, max: mileages.length ? Math.max(...mileages) : 0 },
  };
};

// This component will display the parsed data in a table
function VehicleDataTable({ vehicles }: { vehicles: LocalVehicle[] }) {
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 100;

  useEffect(() => {
    setCurrentPage(1);
  }, [vehicles]);

  if (vehicles.length === 0) {
    return null;
  }

  const totalPages = Math.ceil(vehicles.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const currentVehicles = vehicles.slice(startIndex, endIndex);

  const goToNextPage = () => {
    setCurrentPage((page) => Math.min(page + 1, totalPages));
  };

  const goToPreviousPage = () => {
    setCurrentPage((page) => Math.max(page - 1, 1));
  };

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle>Data Preview</CardTitle>
        <CardDescription>
          Showing {startIndex + 1}-{Math.min(endIndex, vehicles.length)} of {vehicles.length} records.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="relative h-[600px] border rounded-md overflow-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-muted z-10">
              <TableRow>
                <TableHead className="sticky left-0 bg-muted">S.No.</TableHead>
                <TableHead>Make</TableHead>
                <TableHead>Model</TableHead>
                <TableHead>Year</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Mileage</TableHead>
                <TableHead>VIN</TableHead>
                <TableHead>Stock #</TableHead>
                <TableHead>Condition</TableHead>
                <TableHead>Link</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {currentVehicles.map((vehicle, index) => (
                <TableRow key={startIndex + index}>
                  <TableCell className="sticky left-0 bg-card">{startIndex + index + 1}</TableCell>
                  <TableCell>{vehicle.make}</TableCell>
                  <TableCell>{vehicle.model}</TableCell>
                  <TableCell>{vehicle.year}</TableCell>
                  <TableCell>{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(vehicle.price)}</TableCell>
                  <TableCell>{vehicle.mileage.toLocaleString()} km</TableCell>
                  <TableCell>{vehicle.vin}</TableCell>
                  <TableCell>{vehicle.stock_number}</TableCell>
                  <TableCell>{vehicle.condition}</TableCell>
                  <TableCell>
                    {vehicle.listing_link && vehicle.listing_link !== '#' ? (
                      <a href={vehicle.listing_link} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex justify-center">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
      <CardFooter className="flex items-center justify-between">
         <p className="text-sm text-muted-foreground">
            Page {currentPage} of {totalPages}
          </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            onClick={goToPreviousPage}
            disabled={currentPage === 1}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            onClick={goToNextPage}
            disabled={currentPage === totalPages}
          >
            Next
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}


function SubmitButton({ uploadStatus }: { uploadStatus: UploadStatus }) {
  const isSubmitting = uploadStatus === 'parsing';

  const buttonText: Record<UploadStatus, string> = {
    idle: 'Preview Data',
    parsing: 'Parsing file...',
    success: 'Data Loaded',
    error: 'Parsing Failed',
  };

  return (
    <Button type="submit" disabled={isSubmitting}>
      {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {buttonText[uploadStatus]}
    </Button>
  );
}

function FileUploadArea({ onDataParsed }: { onDataParsed: (data: LocalVehicle[]) => void }) {
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle');

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.includes('json') && !file.name.endsWith('.json') && !file.type.includes('csv') && !file.name.endsWith('.csv')) {
        toast({
            title: 'Invalid File Type',
            description: "Only JSON and CSV files are supported.",
            variant: 'destructive',
        });
        setSelectedFile(null);
        if(fileInputRef.current) fileInputRef.current.value = "";
        return;
      }
      setSelectedFile(file);
      setUploadStatus('idle');
    }
  };

  const normalizeVehicleData = (data: any[]): LocalVehicle[] => {
    return data.map(v => ({
      make: v.make || 'Unknown',
      model: v.model || 'Unknown',
      year: parseInt(v.year, 10) || new Date().getFullYear(),
      price: parseFloat(v.price) || 0,
      vin: v.vin || `VIN${Date.now()}${Math.random()}`,
      stock_number: v.stock_number || v.stockNumber || `SN${Date.now()}${Math.random()}`,
      features: (typeof v.features === 'string' && v.features) ? v.features.split(',').map(f => f.trim()) : [],
      trim: v.trim || 'Base',
      mileage: parseInt(String(v.mileage || v.kilometers || '0').replace(/[^0-9]/g, ''), 10) || 0,
      transmission: (v.transmission as Vehicle['transmission']) || 'Automatic',
      fuel_type: (v.fuel_type || v.fuelType) as Vehicle['fuel_type'] || 'Gasoline',
      body_type: (v.body_type || v.bodyType) as Vehicle['body_type'] || 'Sedan',
      drivetrain: (v.drivetrain as Vehicle['drivetrain']) || 'FWD',
      color: v.color || 'Black',
      engine_cylinders: parseInt(String(v.engine_cylinders || v.engineCylinders || '4'), 10) || 4,
      engine_displacement: v.engine_displacement || v.engineDisplacement || '2.0L',
      condition: (v.condition as Vehicle['condition']) || 'New',
      listing_link: v.listing_link || v.listingLink || '#',
      carfax_link: v.carfax_link || v.carfaxLink || null,
      dealer_name: v.dealer_name || v.dealerName || 'DriveYard',
      province: v.province || 'Ontario',
      status: (v.status as Vehicle['status']) || 'Active',
      created_at: v.created_at || v.createdAt || new Date().toISOString(),
      last_seen: v.last_seen || v.lastSeen || new Date().toISOString(),
      image_url: v.image_url || v.imageUrl || 'https://picsum.photos/seed/fallback/600/400',
      image_hint: v.image_hint || v.imageHint || 'car placeholder',
    }));
  }

  const handleImport = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast({ title: 'Error', description: 'Please select a file.', variant: 'destructive' });
      return;
    }
    
    setUploadStatus('parsing');
    try {
        let vehiclesFromFile: any[] = [];
        if (selectedFile.type.includes('json') || selectedFile.name.endsWith('.json')) {
            const text = await selectedFile.text();
            vehiclesFromFile = JSON.parse(text);
        } else if (selectedFile.type.includes('csv') || selectedFile.name.endsWith('.csv')) {
            vehiclesFromFile = await new Promise((resolve, reject) => {
                Papa.parse(selectedFile, {
                    header: true,
                    skipEmptyLines: true,
                    complete: (results) => resolve(results.data),
                    error: (error) => reject(error),
                });
            });
        }
        
      if (!Array.isArray(vehiclesFromFile)) {
        throw new Error("Invalid file format. Expected an array of vehicles.");
      }

      const newVehicles = normalizeVehicleData(vehiclesFromFile);
      
      onDataParsed(newVehicles);
      
      setUploadStatus('success');
      toast({
        title: 'Success',
        description: `File parsed successfully. Loaded ${newVehicles.length} vehicles for preview.`,
      });
      formRef.current?.reset();
      setSelectedFile(null);
      
      setTimeout(() => setUploadStatus('idle'), 3000);

    } catch (e: any) {
      setUploadStatus('error');
      toast({ title: 'Error processing file', description: e.message, variant: 'destructive' });
      setTimeout(() => setUploadStatus('idle'), 3000);
    }
  };

  return (
    <form ref={formRef} onSubmit={handleImport}>
      {selectedFile ? (
        <div className="flex items-center justify-between w-full h-32 border-2 border-dashed rounded-lg p-4 bg-muted/20">
            <div className='flex items-center gap-3'>
                <FileIcon className="w-8 h-8 text-muted-foreground" />
                <div>
                    <p className='font-medium'>{selectedFile.name}</p>
                    <p className='text-sm text-muted-foreground'>{(selectedFile.size / 1024).toFixed(2)} KB</p>
                </div>
            </div>
            <Button variant="ghost" size="icon" onClick={() => {
                setSelectedFile(null)
                if(fileInputRef.current) fileInputRef.current.value = "";
            }}>
                <X className='w-5 h-5'/>
            </Button>
        </div>
      ) : (
        <div className="flex items-center justify-center w-full">
            <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-muted/50 transition-colors">
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <FileUp className="w-10 h-10 mb-3 text-muted-foreground" />
                <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold text-primary">Click to upload</span> or drag and drop</p>
                <p className="text-xs text-muted-foreground">JSON or CSV files</p>
            </div>
            <Input id="dropzone-file" name="dropzone-file" type="file" className="hidden" ref={fileInputRef} onChange={handleFileChange} accept=".json,.csv" />
            </label>
        </div>
      )}
      <div className="mt-6 flex justify-end">
        <SubmitButton uploadStatus={uploadStatus} />
      </div>
    </form>
  );
}

function ManualEntryForm({ onVehicleAdded }: { onVehicleAdded: (vehicle: LocalVehicle) => void }) {
    const { toast } = useToast();
    const formRef = useRef<HTMLFormElement>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        
        setIsSubmitting(true);
        const formData = new FormData(formRef.current!);

        const make = formData.get("make") as string;
        const model = formData.get("model") as string;
        const year = parseInt(formData.get("year") as string, 10);

        if (!make || !model || !year) {
            toast({ title: 'Error', description: 'Make, Model, and Year are required.', variant: 'destructive' });
            setIsSubmitting(false);
            return;
        }
  
        try {
            const newVehicleData: LocalVehicle = {
                make,
                model,
                year,
                price: Number(formData.get("price")) || 0,
                mileage: Number(formData.get("mileage")) || 0,
                vin: (formData.get("vin") as string) || `VIN${Date.now()}`,
                stock_number: (formData.get("stock_number") as string) || `SN${Date.now()}`,
                features: formData.get("features")?.toString().split(',').map(f => f.trim()) || [],
                trim: 'Base',
                transmission: 'Automatic',
                fuel_type: 'Gasoline',
                body_type: 'Sedan',
                drivetrain: 'FWD',
                color: 'Black',
                engine_cylinders: 4,
                engine_displacement: '2.0L',
                condition: 'New',
                listing_link: '#',
                carfax_link: null,
                dealer_name: 'DriveYard',
                province: 'Ontario',
                status: 'Active',
                created_at: new Date().toISOString(),
                last_seen: new Date().toISOString(),
                image_url: 'https://picsum.photos/seed/fallback/600/400',
                image_hint: 'car placeholder',
            };

            onVehicleAdded(newVehicleData);

            toast({ title: 'Success', description: `Successfully added ${year} ${make} ${model} to preview.` });
            formRef.current?.reset();

        } catch (e: any) {
            toast({ title: 'Error adding vehicle', description: e.message, variant: 'destructive' });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form ref={formRef} onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
                <Label htmlFor="make">Make</Label>
                <Input id="make" name="make" placeholder="e.g., Toyota" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="model">Model</Label>
                <Input id="model" name="model" placeholder="e.g., Camry" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="year">Year</Label>
                <Input id="year" name="year" type="number" placeholder="e.g., 2023" required />
            </div>
            <div className="space-y-2">
                <Label htmlFor="price">Price</Label>
                <Input id="price" name="price" type="number" placeholder="e.g., 25000" />
            </div>
            <div className="space-y-2">
                <Label htmlFor="mileage">Mileage (km)</Label>
                <Input id="mileage" name="mileage" type="number" placeholder="e.g., 50000" />
            </div>
             <div className="space-y-2">
                <Label htmlFor="vin">VIN</Label>
                <Input id="vin" name="vin" placeholder="Vehicle Identification Number" />
            </div>
             <div className="space-y-2">
                <Label htmlFor="stock_number">Stock Number</Label>
                <Input id="stock_number" name="stock_number" placeholder="Dealer stock number" />
            </div>
            <div className="space-y-2 md:col-span-2">
                <Label htmlFor="features">Features</Label>
                <Textarea id="features" name="features" placeholder="e.g., Backup Camera, Bluetooth, Apple CarPlay" />
                <p className="text-xs text-muted-foreground">Separate features with a comma.</p>
            </div>
            <div className="md:col-span-2 flex justify-end">
                 <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Add Vehicle
                </Button>
            </div>
        </form>
    );
}

export default function UploadPage() {
  const [vehicles, setVehicles] = useState<LocalVehicle[]>([]);
  const searchParams = useSearchParams();

  const handleDataParsed = (data: LocalVehicle[]) => {
    setVehicles(data);
  };
  
  const handleVehicleAdded = (vehicle: LocalVehicle) => {
    setVehicles(prevVehicles => [vehicle, ...prevVehicles]);
  };

  const filterOptions = useMemo(() => getFilterOptions(vehicles), [vehicles]);

  const filteredAndSortedVehicles = useMemo(() => {
    let filtered = [...vehicles];

    const make = searchParams.get('make');
    if (make) filtered = filtered.filter(v => v.make === make);
    
    const model = searchParams.get('model');
    if (model) filtered = filtered.filter(v => v.model === model);
    
    const trim = searchParams.get('trim');
    if (trim) filtered = filtered.filter(v => v.trim === trim);
    
    const transmission = searchParams.get('transmission');
    if (transmission) filtered = filtered.filter(v => v.transmission === transmission);
    
    const fuelType = searchParams.get('fuelType');
    if (fuelType) filtered = filtered.filter(v => v.fuel_type === fuelType);
    
    const bodyType = searchParams.get('bodyType');
    if (bodyType) filtered = filtered.filter(v => v.body_type === bodyType);
    
    const drivetrain = searchParams.get('drivetrain');
    if (drivetrain) filtered = filtered.filter(v => v.drivetrain === drivetrain);
    
    const condition = searchParams.get('condition');
    if (condition) filtered = filtered.filter(v => v.condition === condition);
    
    const province = searchParams.get('province');
    if (province) filtered = filtered.filter(v => v.province === province);

    const minYear = searchParams.get('minYear');
    if (minYear) filtered = filtered.filter(v => v.year >= parseInt(minYear));
    
    const maxYear = searchParams.get('maxYear');
    if (maxYear) filtered = filtered.filter(v => v.year <= parseInt(maxYear));

    const minPrice = searchParams.get('minPrice');
    if (minPrice) filtered = filtered.filter(v => v.price >= parseInt(minPrice));
    
    const maxPrice = searchParams.get('maxPrice');
    if (maxPrice) filtered = filtered.filter(v => v.price <= parseInt(maxPrice));

    const minMileage = searchParams.get('minMileage');
    if (minMileage) filtered = filtered.filter(v => v.mileage >= parseInt(minMileage));
    
    const maxMileage = searchParams.get('maxMileage');
    if (maxMileage) filtered = filtered.filter(v => v.mileage <= parseInt(maxMileage));

    const search = searchParams.get('search');
    if (search) {
      const lowercasedSearch = search.toLowerCase();
      filtered = filtered.filter(v => 
        v.make.toLowerCase().includes(lowercasedSearch) ||
        v.model.toLowerCase().includes(lowercasedSearch) ||
        v.vin.toLowerCase().includes(lowercasedSearch) ||
        String(v.year).includes(lowercasedSearch)
      );
    }
    
    const sortBy = searchParams.get('sortBy') || 'newest';
    switch (sortBy) {
        case 'price-asc':
            filtered.sort((a, b) => a.price - b.price);
            break;
        case 'price-desc':
            filtered.sort((a, b) => b.price - a.price);
            break;
        case 'mileage-asc':
            filtered.sort((a, b) => a.mileage - b.mileage);
            break;
        case 'year-desc':
            filtered.sort((a, b) => b.year - a.year);
            break;
        case 'newest':
        default:
            filtered.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            break;
    }

    return filtered;
  }, [vehicles, searchParams]);

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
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
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-8">
                <h1 className="text-3xl font-headline font-bold tracking-tight sm:text-4xl">
                    Upload Inventory
                </h1>
                <p className="mt-2 text-lg text-muted-foreground">
                    Add vehicles to your inventory by uploading a file or entering details manually.
                </p>
            </div>
            <Tabs defaultValue="file" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="file"><FilePlus2 className="w-4 h-4 mr-2" />File Upload</TabsTrigger>
                <TabsTrigger value="manual"><ListPlus className="w-4 h-4 mr-2" />Manual Entry</TabsTrigger>
              </TabsList>
              <TabsContent value="file">
                <Card>
                  <CardHeader>
                    <CardTitle>Upload a file</CardTitle>
                    <CardDescription>
                        Drag and drop your inventory file here or click to select a file. Data will be shown in a table below for preview.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <FileUploadArea onDataParsed={handleDataParsed} />
                  </CardContent>
                </Card>
              </TabsContent>
              <TabsContent value="manual">
                <Card>
                  <CardHeader>
                    <CardTitle>Add a single vehicle</CardTitle>
                    <CardDescription>
                        Fill out the form below to add a new vehicle to the preview table.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ManualEntryForm onVehicleAdded={handleVehicleAdded} />
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>

            <VehicleDataTable vehicles={filteredAndSortedVehicles} />
          </div>
        </SidebarInset>
      </div>
    </div>
  );
}
