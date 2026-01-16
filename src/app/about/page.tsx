import { Car, Building, Target } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DriveYardLogo } from '@/components/icons';

export default function AboutPage() {
  return (
    <div className="container mx-auto py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <DriveYardLogo className="h-12 w-auto mx-auto mb-4" />
          <h1 className="text-4xl font-headline font-bold tracking-tight sm:text-5xl">
            Powering Dealerships with Data
          </h1>
          <p className="mt-4 text-xl text-muted-foreground">
            DriveYard is a modern vehicle inventory management platform designed to give dealerships a competitive edge.
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 text-center mb-16">
            <div className="flex flex-col items-center">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                    <Car size={32} />
                </div>
                <h3 className="text-lg font-bold font-headline">Smart Inventory</h3>
                <p className="text-muted-foreground">Effortlessly manage and showcase your vehicles.</p>
            </div>
            <div className="flex flex-col items-center">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                    <Building size={32} />
                </div>
                <h3 className="text-lg font-bold font-headline">Dealer Focused</h3>
                <p className="text-muted-foreground">Built from the ground up for automotive professionals.</p>
            </div>
            <div className="flex flex-col items-center">
                <div className="flex items-center justify-center h-16 w-16 rounded-full bg-primary/10 text-primary mb-4">
                    <Target size={32} />
                </div>
                <h3 className="text-lg font-bold font-headline">Actionable Insights</h3>
                <p className="text-muted-foreground">Use AI to turn data into sales.</p>
            </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Our Mission</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-muted-foreground">
            <p>
              Our mission is to provide dealerships with an intuitive, powerful, and affordable inventory management system. We believe that by leveraging modern technology and data analytics, we can help dealerships of all sizes streamline their operations, make smarter decisions, and ultimately sell more cars.
            </p>
            <p>
              From seamless data uploads to AI-powered sales analysis, DriveYard is more than just a tool—it's a partner in your dealership's success. We are committed to continuous innovation and providing exceptional support to our clients.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
