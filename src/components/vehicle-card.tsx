import Image from 'next/image';
import Link from 'next/link';
import { Car, Cog, Fuel, Gauge, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { Vehicle } from '@/types';

type VehicleCardProps = {
  vehicle: Vehicle;
  view: 'grid' | 'list';
};

const KeySpec = ({ icon: Icon, label }: { icon: React.ElementType; label: string }) => (
  <div className="flex items-center text-xs text-muted-foreground">
    <Icon className="w-3.5 h-3.5 mr-1.5" />
    <span>{label}</span>
  </div>
);

export default function VehicleCard({ vehicle, view }: VehicleCardProps) {
  const isGrid = view === 'grid';
  const imageUrl = vehicle.image_url || 'https://picsum.photos/seed/fallback/600/400';
  const imageHint = vehicle.image_hint || 'car placeholder';

  return (
    <Link href={`/vehicles/${vehicle.id}`} className="group block">
      <Card
        className={cn(
          'overflow-hidden transition-all duration-300 group-hover:shadow-lg',
          isGrid ? 'flex flex-col h-full' : 'md:flex'
        )}
      >
        <div className={cn('relative', isGrid ? 'aspect-[3/2]' : 'md:w-1/3 md:aspect-[3/2]')}>
          <Image
            src={imageUrl}
            alt={`${vehicle.make} ${vehicle.model}`}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            data-ai-hint={imageHint}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          />
          {vehicle.condition === 'New' && <Badge className="absolute top-3 right-3 bg-primary">New</Badge>}
        </div>

        <div className={cn('flex flex-col', isGrid ? 'flex-1' : 'md:w-2/3')}>
          <CardHeader className={isGrid ? 'pb-2' : 'pb-2'}>
            <CardTitle className="text-lg font-headline font-bold leading-tight group-hover:text-primary transition-colors">
              {vehicle.year} {vehicle.make} {vehicle.model}
            </CardTitle>
            <p className="text-sm text-muted-foreground">{vehicle.trim}</p>
          </CardHeader>
          
          <CardContent className={cn('flex-1', isGrid ? 'py-2' : 'pt-0 pb-4')}>
            <div className="flex items-baseline gap-2 mb-4">
              <p className="text-2xl font-bold text-primary">
                {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 }).format(vehicle.price)}
              </p>
              {vehicle.status === 'Sold' && <Badge variant="destructive">Sold</Badge>}
            </div>
            
            <div className={cn(
                'grid gap-y-2 gap-x-4', 
                isGrid ? 'grid-cols-2' : 'grid-cols-2'
              )}
            >
              <KeySpec icon={Gauge} label={`${vehicle.mileage.toLocaleString()} km`} />
              <KeySpec icon={Cog} label={vehicle.transmission} />
              <KeySpec icon={Fuel} label={vehicle.fuel_type} />
              <KeySpec icon={Car} label={vehicle.drivetrain} />
              {!isGrid && <KeySpec icon={MapPin} label={vehicle.province} />}
              {!isGrid && <KeySpec icon={Car} label={vehicle.body_type} />}
            </div>
          </CardContent>

          <CardFooter className={isGrid ? 'pt-2 pb-4 px-6' : 'pt-0 pb-4 px-6'}>
             <p className="text-xs text-muted-foreground w-full">Stock #: {vehicle.stock_number}</p>
          </CardFooter>
        </div>
      </Card>
    </Link>
  );
}
