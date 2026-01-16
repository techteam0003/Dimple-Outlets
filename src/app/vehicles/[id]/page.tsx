'use client';

import { notFound, useParams } from 'next/navigation';
import Image from 'next/image';
import { doc } from 'firebase/firestore';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, ExternalLink, MapPin, Printer, Share2, ShieldCheck } from 'lucide-react';
import VehicleDetailGallery from '@/components/vehicle-detail-gallery';
import { Skeleton } from '@/components/ui/skeleton';
import type { Vehicle } from '@/types';


function VehicleDetailSkeleton() {
  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="grid lg:grid-cols-5 gap-8">
        <div className="lg:col-span-3">
          <Skeleton className="w-full aspect-[4/3] rounded-lg" />
          <div className="grid grid-cols-5 gap-2 mt-4">
            <Skeleton className="w-full aspect-video rounded-md" />
            <Skeleton className="w-full aspect-video rounded-md" />
            <Skeleton className="w-full aspect-video rounded-md" />
            <Skeleton className="w-full aspect-video rounded-md" />
            <Skeleton className="w-full aspect-video rounded-md" />
          </div>
        </div>
        <div className="lg:col-span-2 space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-6 w-1/4" />
          </div>
          <Skeleton className="h-12 w-1/2" />
          <div className="flex gap-2">
            <Skeleton className="h-11 w-36" />
            <Skeleton className="h-11 w-48" />
          </div>
          <Card>
            <CardHeader><Skeleton className="h-7 w-40" /></CardHeader>
            <CardContent className="space-y-3">
              {[...Array(9)].map((_, i) => <Skeleton key={i} className="h-5 w-full" />)}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function VehicleDetailPage() {
  const params = useParams();
  const vehicleId = params.id as string;
  const firestore = useFirestore();

  const vehicleRef = useMemoFirebase(() => {
    if (!firestore || !vehicleId) return null;
    return doc(firestore, 'vehicles', vehicleId);
  }, [firestore, vehicleId]);

  const { data: vehicle, isLoading, error } = useDoc<Vehicle>(vehicleRef);

  if (isLoading) {
    return <VehicleDetailSkeleton />;
  }

  if (!vehicle) {
    notFound();
  }

  const specItems = [
    { label: "Mileage", value: `${vehicle.mileage.toLocaleString()} km` },
    { label: "Transmission", value: vehicle.transmission },
    { label: "Drivetrain", value: vehicle.drivetrain },
    { label: "Fuel Type", value: vehicle.fuel_type },
    { label: "Body Type", value: vehicle.body_type },
    { label: "Exterior Color", value: vehicle.color },
    { label: "Engine", value: `${vehicle.engine_displacement} ${vehicle.engine_cylinders}-Cylinder` },
    { label: "Stock #", value: vehicle.stock_number },
    { label: "VIN", value: vehicle.vin },
  ];

  return (
    <div className="container mx-auto py-8 px-4 sm:px-6 lg:px-8">
      <div className="grid lg:grid-cols-5 gap-8">
        <div className="lg:col-span-3">
          <VehicleDetailGallery vehicle={vehicle} />
        </div>

        <div className="lg:col-span-2">
          <div className="space-y-6">
            <div className="border-b pb-4">
              <Badge variant="outline" className="mb-2">{vehicle.condition}</Badge>
              <h1 className="text-3xl font-headline font-bold tracking-tight sm:text-4xl">
                {vehicle.year} {vehicle.make} {vehicle.model}
              </h1>
              <p className="text-lg text-muted-foreground">{vehicle.trim}</p>
            </div>
            
            <div className="space-y-2">
                <p className="text-4xl font-bold text-primary">
                    {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(vehicle.price)}
                </p>
                {vehicle.status !== "Active" && <Badge variant={vehicle.status === 'Sold' ? 'destructive' : 'secondary'}>{vehicle.status}</Badge>}
            </div>
            
            <div className="flex flex-wrap gap-2">
                <Button size="lg">Contact Dealer</Button>
                {vehicle.carfax_link && (
                    <Button size="lg" variant="outline" asChild>
                        <a href={vehicle.carfax_link} target="_blank" rel="noopener noreferrer">
                            <ShieldCheck className="w-4 h-4 mr-2"/>
                            View Carfax Report
                        </a>
                    </Button>
                )}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-xl">Key Specifications</CardTitle>
                </CardHeader>
                <CardContent>
                    <ul className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                        {specItems.map(item => (
                            <li key={item.label} className="flex justify-between border-b pb-2">
                                <span className="text-muted-foreground">{item.label}</span>
                                <span className="font-semibold">{item.value}</span>
                            </li>
                        ))}
                    </ul>
                </CardContent>
            </Card>

             {vehicle.features && vehicle.features.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="font-headline text-xl">Features</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    {vehicle.features.map((feature, i) => (
                      <li key={i} className="flex items-center">
                        <CheckCircle className="w-4 h-4 mr-2 text-green-500" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="font-headline text-xl">Dealer Information</CardTitle>
                </CardHeader>
                <CardContent className="text-sm space-y-2">
                    <p className="font-semibold">{vehicle.dealer_name}</p>
                    <div className="flex items-center text-muted-foreground">
                        <MapPin className="w-4 h-4 mr-2" />
                        <span>{vehicle.province}</span>
                    </div>
                </CardContent>
            </Card>
            
            <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm"><Share2 className="w-4 h-4 mr-2"/>Share</Button>
                <Button variant="ghost" size="sm"><Printer className="w-4 h-4 mr-2"/>Print</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
