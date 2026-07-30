
'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Users,
  FileSpreadsheet,
  History,
  FileText,
  LogOut,
  Menu,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';
import { WholesaleLogo } from './icons';
import { useAuth } from '@/firebase';

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/customers', label: 'Customers', icon: Users },
  { href: '/import', label: 'Import Excel', icon: FileSpreadsheet },
  { href: '/collection', label: 'Daily Collection', icon: History },
  { href: '/reports', label: 'Reports', icon: FileText },
];

export default function Header() {
  const pathname = usePathname();
  const auth = useAuth();
  const router = useRouter();

  if (pathname === '/login') return null;

  const handleLogout = async () => {
    await auth.signOut();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container flex h-16 items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/dashboard" className="flex items-center space-x-2">
            <WholesaleLogo className="h-6 w-auto text-primary" />
            <span className="font-headline font-bold text-xl hidden sm:inline-block">DImple <span className="text-primary">Outlets</span></span>
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'transition-colors hover:text-foreground font-medium flex items-center gap-2',
                  pathname.startsWith(item.href) ? 'text-primary' : 'text-foreground/60'
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          <div className="md:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left">
                <div className="flex flex-col space-y-4 mt-8">
                  <div className="px-3 mb-4">
                     <span className="font-headline font-bold text-xl">DImple <span className="text-primary">Outlets</span></span>
                  </div>
                  {navItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        'flex items-center gap-3 rounded-md px-3 py-2 text-lg font-medium',
                        pathname.startsWith(item.href) ? 'bg-primary/10 text-primary' : 'text-muted-foreground'
                      )}
                    >
                      <item.icon className="h-5 w-5" />
                      {item.label}
                    </Link>
                  ))}
                  <Button variant="ghost" className="justify-start gap-3 px-3 h-auto py-2 text-lg" onClick={handleLogout}>
                    <LogOut className="h-5 w-5" />
                    Logout
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
          <Button variant="ghost" size="sm" className="hidden md:flex" onClick={handleLogout}>
            <LogOut className="h-4 w-4 mr-2" />
            Logout (BK)
          </Button>
        </div>
      </div>
    </header>
  );
}
