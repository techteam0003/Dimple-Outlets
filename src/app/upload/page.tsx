'use client';

import { useState, useRef, FormEvent } from 'react';
import { FileUp, FilePlus2, ListPlus, Loader2, File as FileIcon, X } from 'lucide-react';
import Papa from 'papaparse';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useUser } from '@/firebase';
import { addVehicle, addVehicles } from '@/lib/vehicle-actions';
import { Vehicle } from '@/types';

type UploadStatus = 'idle' | 'parsing' | 'uploading' | 'success' | 'error';

function SubmitButton({ uploadStatus }: { uploadStatus: UploadStatus }) {
  const isSubmitting = uploadStatus === 'parsing' || uploadStatus === 'uploading';

  const buttonText: Record<UploadStatus, string> = {
    idle: 'Import Data',
    parsing: 'Parsing file...',
    uploading: 'Uploading to database...',
    success: 'Import Successful',
    error: 'Import Failed',
  };

  return (
    <Button type="submit" disabled={isSubmitting}>
      {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {buttonText[uploadStatus]}
    </Button>
  );
}

function FileUploadArea() {
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<UploadStatus>('idle');
  const firestore = useFirestore();
  const { user } = useUser();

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

  const normalizeVehicleData = (data: any[]): Omit<Vehicle, 'id' | 'creatorId'>[] => {
    return data.map(v => ({
      make: v.make || 'Unknown',
      model: v.model || 'Unknown',
      year: parseInt(v.year, 10) || new Date().getFullYear(),
      price: parseFloat(v.price) || 0,
      vin: v.vin || `VIN${Date.now()}${Math.random()}`,
      stock_number: v.stock_number || `SN${Date.now()}${Math.random()}`,
      features: (typeof v.features === 'string' && v.features) ? v.features.split(',').map(f => f.trim()) : [],
      trim: v.trim || 'Base',
      mileage: parseInt(v.mileage, 10) || 0,
      transmission: (v.transmission as Vehicle['transmission']) || 'Automatic',
      fuel_type: (v.fuel_type as Vehicle['fuel_type']) || 'Gasoline',
      body_type: (v.body_type as Vehicle['body_type']) || 'Sedan',
      drivetrain: (v.drivetrain as Vehicle['drivetrain']) || 'FWD',
      color: v.color || 'Black',
      engine_cylinders: parseInt(v.engine_cylinders, 10) || 4,
      engine_displacement: v.engine_displacement || '2.0L',
      condition: (v.condition as Vehicle['condition']) || 'Used',
      listing_link: v.listing_link || '#',
      carfax_link: v.carfax_link || null,
      dealer_name: v.dealer_name || 'DriveYard',
      province: v.province || 'Ontario',
      status: (v.status as Vehicle['status']) || 'Active',
      created_at: v.created_at || new Date().toISOString(),
      last_seen: v.last_seen || new Date().toISOString(),
      image_url: v.image_url || 'https://picsum.photos/seed/fallback/600/400',
      image_hint: v.image_hint || 'car placeholder',
    }));
  }

  const handleImport = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      toast({ title: 'Error', description: 'Please select a file.', variant: 'destructive' });
      return;
    }
    if (!firestore || !user) {
      toast({ title: 'Error', description: 'Could not connect to database. Please try again.', variant: 'destructive' });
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

      setUploadStatus('uploading');
      await addVehicles(firestore, user.uid, newVehicles);
      
      setUploadStatus('success');
      toast({
        title: 'Success',
        description: `File imported successfully. Added ${newVehicles.length} vehicles.`,
      });
      formRef.current?.reset();
      setSelectedFile(null);
      
      // Reset status after a delay
      setTimeout(() => setUploadStatus('idle'), 3000);

    } catch (e: any) {
      setUploadStatus('error');
      toast({ title: 'Error processing file', description: e.message, variant: 'destructive' });
      // Reset status after a delay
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
            <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-muted/50 transition-colors">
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

function ManualEntryForm() {
    const { toast } = useToast();
    const formRef = useRef<HTMLFormElement>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const firestore = useFirestore();
    const { user } = useUser();

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        
        if (!firestore || !user) {
          toast({ title: 'Error', description: 'Could not connect to database. Please try again.', variant: 'destructive' });
          return;
        }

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
            const newVehicleData: Omit<Vehicle, 'id' | 'creatorId'> = {
                make,
                model,
                year,
                price: Number(formData.get("price")) || 0,
                vin: (formData.get("vin") as string) || `VIN${Date.now()}`,
                stock_number: (formData.get("stock_number") as string) || `SN${Date.now()}`,
                features: formData.get("features")?.toString().split(',').map(f => f.trim()) || [],
                trim: 'Base',
                mileage: 0,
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

            await addVehicle(firestore, user.uid, newVehicleData);

            toast({ title: 'Success', description: `Successfully added ${year} ${make} ${model}.` });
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
  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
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
                    Drag and drop your inventory file here or click to select a file.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <FileUploadArea />
              </CardContent>
            </Card>
          </TabsContent>
          <TabsContent value="manual">
            <Card>
              <CardHeader>
                <CardTitle>Add a single vehicle</CardTitle>
                <CardDescription>
                    Fill out the form below to add a new vehicle to your inventory.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ManualEntryForm />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
