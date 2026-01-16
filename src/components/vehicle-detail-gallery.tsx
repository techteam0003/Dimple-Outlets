'use client';
import Image from 'next/image';
import { useState } from 'react';
import { Card, CardContent } from "@/components/ui/card"
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel"
import { cn } from '@/lib/utils';
import type { Vehicle } from '@/types';

type Props = {
    vehicle: Vehicle;
}

export default function VehicleDetailGallery({ vehicle }: Props) {
    const [api, setApi] = useState<CarouselApi>()
    const [current, setCurrent] = useState(0)

    const images = [
        vehicle.image_url,
        "https://picsum.photos/seed/car-interior/800/600",
        "https://picsum.photos/seed/car-engine/800/600",
        "https://picsum.photos/seed/car-wheel/800/600",
        "https://picsum.photos/seed/car-back/800/600"
    ].filter(Boolean) as string[];

    const imageHints = [
        vehicle.image_hint,
        "car interior",
        "car engine",
        "car wheel",
        "car back"
    ]

    return (
        <div className="space-y-4">
             <Carousel setApi={setApi} className="w-full">
                <CarouselContent>
                    {images.map((src, index) => (
                    <CarouselItem key={index}>
                        <Card className="overflow-hidden">
                        <CardContent className="p-0 aspect-[4/3] relative">
                            <Image 
                                src={src} 
                                alt={`${vehicle.make} ${vehicle.model} view ${index + 1}`} 
                                fill
                                className="object-cover"
                                data-ai-hint={imageHints[index]}
                                sizes="(max-width: 1024px) 100vw, 60vw"
                            />
                        </CardContent>
                        </Card>
                    </CarouselItem>
                    ))}
                </CarouselContent>
                <CarouselPrevious className="left-4" />
                <CarouselNext className="right-4" />
            </Carousel>

            <div className="grid grid-cols-5 gap-2">
                {images.map((src, index) => (
                    <button 
                        key={index}
                        onClick={() => api?.scrollTo(index)}
                        className={cn(
                            "aspect-video relative rounded-md overflow-hidden transition-opacity",
                            index === current ? "ring-2 ring-primary ring-offset-2" : "opacity-60 hover:opacity-100"
                        )}
                    >
                         <Image 
                            src={src} 
                            alt={`${vehicle.make} ${vehicle.model} thumbnail ${index + 1}`} 
                            fill
                            className="object-cover"
                            data-ai-hint={imageHints[index]}
                            sizes="20vw"
                        />
                    </button>
                ))}
            </div>
        </div>
    )
}
