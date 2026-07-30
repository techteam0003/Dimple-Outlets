
'use client';

import Link from 'next/link';
import { ArrowRight, BarChart3, Car, ShieldCheck, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Image from 'next/image';

export default function LandingPage() {
  return (
    <div className="flex flex-col w-full">
      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden bg-background">
        <div className="container relative z-10 px-4 mx-auto">
          <div className="flex flex-wrap items-center -mx-4">
            <div className="w-full lg:w-1/2 px-4 mb-12 lg:mb-0">
              <div className="max-w-lg">
                <h1 className="mb-6 text-5xl lg:text-6xl font-headline font-bold leading-tight">
                  The Intelligent Way to <span className="text-primary">Manage</span> Your Inventory
                </h1>
                <p className="mb-8 text-xl text-muted-foreground">
                  DriveYard empowers dealerships with AI-driven insights, seamless data imports, and a stunning catalog for your customers.
                </p>
                <div className="flex flex-wrap gap-4">
                  <Button size="lg" asChild>
                    <Link href="/inventory">
                      Browse Inventory <ArrowRight className="ml-2 h-5 w-5" />
                    </Link>
                  </Button>
                  <Button size="lg" variant="outline" asChild>
                    <Link href="/upload">Start Uploading</Link>
                  </Button>
                </div>
              </div>
            </div>
            <div className="w-full lg:w-1/2 px-4">
              <div className="relative aspect-video rounded-2xl overflow-hidden shadow-2xl">
                <Image
                  src="https://images.unsplash.com/photo-1550009158-9ebf69173e03?auto=format&fit=crop&q=80&w=1200"
                  alt="Modern Dealership"
                  fill
                  className="object-cover"
                  data-ai-hint="luxury dealership"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-muted/30">
        <div className="container px-4 mx-auto">
          <div className="max-w-2xl mx-auto mb-16 text-center">
            <h2 className="mb-4 text-3xl font-headline font-bold">Everything you need to sell faster</h2>
            <p className="text-lg text-muted-foreground">Streamline your operations with our suite of dealer-focused tools.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="bg-card border-none shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="pt-8">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Zap className="h-6 w-6" />
                </div>
                <h3 className="mb-3 text-xl font-bold font-headline">Bulk Upload</h3>
                <p className="text-muted-foreground">
                  Import thousands of records in seconds via CSV or JSON. Preview and filter data before it goes live.
                </p>
              </CardContent>
            </Card>
            <Card className="bg-card border-none shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="pt-8">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <BarChart3 className="h-6 w-6" />
                </div>
                <h3 className="mb-3 text-xl font-bold font-headline">AI Analysis</h3>
                <p className="text-muted-foreground">
                  Let Gemini analyze your inventory to find patterns in sales and suggest pricing optimizations.
                </p>
              </CardContent>
            </Card>
            <Card className="bg-card border-none shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="pt-8">
                <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <h3 className="mb-3 text-xl font-bold font-headline">Secure & Fast</h3>
                <p className="text-muted-foreground">
                  Built on Firebase for enterprise-grade security and real-time updates across all your devices.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-primary text-primary-foreground">
        <div className="container px-4 mx-auto text-center">
          <h2 className="mb-6 text-3xl lg:text-4xl font-headline font-bold">Ready to modernize your dealership?</h2>
          <p className="mb-10 text-xl opacity-90 max-w-xl mx-auto">
            Join hundreds of dealers using DriveYard to manage their inventory more effectively.
          </p>
          <Button size="lg" variant="secondary" asChild className="font-bold">
            <Link href="/inventory">View Demo Inventory</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
