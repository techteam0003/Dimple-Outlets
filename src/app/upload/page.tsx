'use client';

import { useEffect, useRef, useActionState } from 'react';
import { useFormStatus } from 'react-dom';
import { FileUp, FilePlus2, ListPlus, Loader2 } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { addVehicleAction, importDataAction } from './actions';


function SubmitButton({ buttonText }: { buttonText: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
      {buttonText}
    </Button>
  );
}

function FileUploadArea() {
  const [state, dispatch] = useActionState(importDataAction, { message: null, error: null, success: false });
  const { toast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  
  useEffect(() => {
    if (state.message) {
      toast({
        title: state.error ? 'Error' : 'Success',
        description: state.message,
        variant: state.error ? 'destructive' : 'default',
      });
    }
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state, toast]);

  return (
    <form ref={formRef} action={dispatch}>
      <div className="flex items-center justify-center w-full">
        <label htmlFor="dropzone-file" className="flex flex-col items-center justify-center w-full h-64 border-2 border-dashed rounded-lg cursor-pointer bg-card hover:bg-muted/50 transition-colors">
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <FileUp className="w-10 h-10 mb-3 text-muted-foreground" />
            <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold text-primary">Click to upload</span> or drag and drop</p>
            <p className="text-xs text-muted-foreground">CSV, JSON, XLSX, or XLS</p>
          </div>
          <Input id="dropzone-file" name="dropzone-file" type="file" className="hidden" />
        </label>
      </div>
      <div className="mt-6 flex justify-end">
        <SubmitButton buttonText="Import Data" />
      </div>
    </form>
  );
}

function ManualEntryForm() {
    const [state, formAction] = useActionState(addVehicleAction, { message: null, error: null, success: false });
    const { toast } = useToast();
    const formRef = useRef<HTMLFormElement>(null);

    useEffect(() => {
        if (state.message) {
            toast({
                title: state.error ? 'Error' : 'Success',
                description: state.message,
                variant: state.error ? 'destructive' : 'default',
            });
        }
        if (state.success) {
            formRef.current?.reset();
        }
    }, [state, toast]);

    return (
        <form ref={formRef} action={formAction} className="grid grid-cols-1 md:grid-cols-2 gap-6">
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
                <SubmitButton buttonText="Add Vehicle" />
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
