
import 'server-only';
import type { Vehicle, VehicleFilters } from '@/types';
import { PlaceHolderImages } from './placeholder-images';

let vehicles: Vehicle[] = [
  {
    id: 1,
    vin: "1G1FY1EJO",
    make: "Toyota",
    model: "Camry",
    trim: "LE",
    year: 2022,
    price: 25000,
    mileage: 15000,
    transmission: "Automatic",
    fuel_type: "Gasoline",
    body_type: "Sedan",
    drivetrain: "FWD",
    color: "Silver",
    engine_cylinders: 4,
    engine_displacement: "2.5L",
    stock_number: "T12345",
    condition: "Used",
    listing_link: "/vehicles/1",
    carfax_link: null,
    dealer_name: "City Toyota",
    province: "Ontario",
    status: "Active",
    created_at: "2023-10-01",
    last_seen: "2023-10-28",
    features: ["Backup Camera", "Bluetooth", "Apple CarPlay"],
    image_url: PlaceHolderImages.find(p => p.id === 'sedan-1')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'sedan-1')?.imageHint || ''
  },
  {
    id: 2,
    vin: "2HGDE1H5",
    make: "Honda",
    model: "Civic",
    trim: "EX",
    year: 2021,
    price: 22000,
    mileage: 25000,
    transmission: "CVT",
    fuel_type: "Gasoline",
    body_type: "Sedan",
    drivetrain: "FWD",
    color: "White",
    engine_cylinders: 4,
    engine_displacement: "1.5L",
    stock_number: "H54321",
    condition: "Used",
    listing_link: "/vehicles/2",
    carfax_link: "#",
    dealer_name: "Town Honda",
    province: "Quebec",
    status: "Active",
    created_at: "2023-09-15",
    last_seen: "2023-10-25",
    features: ["Sunroof", "Heated Seats", "Lane Assist"],
    image_url: PlaceHolderImages.find(p => p.id === 'sedan-2')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'sedan-2')?.imageHint || ''
  },
  {
    id: 3,
    vin: "1FTFW1E5",
    make: "Ford",
    model: "F-150",
    trim: "XLT",
    year: 2020,
    price: 45000,
    mileage: 50000,
    transmission: "Automatic",
    fuel_type: "Gasoline",
    body_type: "Truck",
    drivetrain: "4WD",
    color: "Red",
    engine_cylinders: 6,
    engine_displacement: "3.5L",
    stock_number: "F98765",
    condition: "Used",
    listing_link: "/vehicles/3",
    carfax_link: "#",
    dealer_name: "Country Ford",
    province: "Alberta",
    status: "Active",
    created_at: "2023-08-20",
    last_seen: "2023-10-27",
    features: ["Towing Package", "Bed Liner", "Sync 3"],
    image_url: PlaceHolderImages.find(p => p.id === 'truck-1')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'truck-1')?.imageHint || ''
  },
  {
    id: 4,
    vin: "JN1AZ0V1",
    make: "Nissan",
    model: "Rogue",
    trim: "SV",
    year: 2023,
    price: 32000,
    mileage: 5000,
    transmission: "CVT",
    fuel_type: "Gasoline",
    body_type: "SUV",
    drivetrain: "AWD",
    color: "Blue",
    engine_cylinders: 4,
    engine_displacement: "2.5L",
    stock_number: "N45678",
    condition: "New",
    listing_link: "/vehicles/4",
    carfax_link: null,
    dealer_name: "Metro Nissan",
    province: "British Columbia",
    status: "Active",
    created_at: "2023-10-10",
    last_seen: "2023-10-28",
    features: ["ProPILOT Assist", "Panoramic Moonroof", "360 Camera"],
    image_url: PlaceHolderImages.find(p => p.id === 'suv-1')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'suv-1')?.imageHint || ''
  },
  {
    id: 5,
    vin: "WBAJU1C5",
    make: "BMW",
    model: "3 Series",
    trim: "330i",
    year: 2021,
    price: 48000,
    mileage: 22000,
    transmission: "Automatic",
    fuel_type: "Gasoline",
    body_type: "Sedan",
    drivetrain: "RWD",
    color: "Black",
    engine_cylinders: 4,
    engine_displacement: "2.0L",
    stock_number: "B78901",
    condition: "Certified",
    listing_link: "/vehicles/5",
    carfax_link: "#",
    dealer_name: "Prestige BMW",
    province: "Ontario",
    status: "Active",
    created_at: "2023-09-01",
    last_seen: "2023-10-26",
    features: ["Leather Seats", "Harman Kardon Sound", "M Sport Package"],
    image_url: PlaceHolderImages.find(p => p.id === 'sedan-2')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'sedan-2')?.imageHint || ''
  },
    {
    id: 6,
    make: "Tesla",
    model: "Model 3",
    trim: "Long Range",
    year: 2023,
    price: 62000,
    mileage: 8000,
    transmission: "Automatic",
    fuel_type: "Electric",
    body_type: "Sedan",
    drivetrain: "AWD",
    vin: "5YJ3E1EB",
    color: "White",
    engine_cylinders: 0,
    engine_displacement: "N/A",
    stock_number: "TSL123",
    condition: "Used",
    listing_link: "/vehicles/6",
    carfax_link: null,
    dealer_name: "EV Universe",
    province: "British Columbia",
    status: "Active",
    created_at: "2023-10-05",
    last_seen: "2023-10-28",
    features: ["Autopilot", "Premium Interior", "Glass Roof"],
    image_url: PlaceHolderImages.find(p => p.id === 'sedan-1')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'sedan-1')?.imageHint || ''
  },
  {
    id: 7,
    make: "Ford",
    model: "Mustang",
    trim: "GT",
    year: 2022,
    price: 55000,
    mileage: 12000,
    transmission: "Manual",
    fuel_type: "Gasoline",
    body_type: "Coupe",
    drivetrain: "RWD",
    vin: "1FATP8C8",
    color: "Blue",
    engine_cylinders: 8,
    engine_displacement: "5.0L",
    stock_number: "FM8492",
    condition: "Used",
    listing_link: "/vehicles/7",
    carfax_link: "#",
    dealer_name: "Performance Ford",
    province: "Alberta",
    status: "Active",
    created_at: "2023-09-22",
    last_seen: "2023-10-27",
    features: ["Performance Pack", "Recaro Seats", "Active Exhaust"],
    image_url: PlaceHolderImages.find(p => p.id === 'coupe-1')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'coupe-1')?.imageHint || ''
  },
  {
    id: 8,
    make: "Toyota",
    model: "RAV4",
    trim: "Hybrid XLE",
    year: 2021,
    price: 38000,
    mileage: 30000,
    transmission: "CVT",
    fuel_type: "Hybrid",
    body_type: "SUV",
    drivetrain: "AWD",
    vin: "2T3H1RFV",
    color: "Gray",
    engine_cylinders: 4,
    engine_displacement: "2.5L",
    stock_number: "TRH234",
    condition: "Certified",
    listing_link: "/vehicles/8",
    carfax_link: "#",
    dealer_name: "City Toyota",
    province: "Quebec",
    status: "Active",
    created_at: "2023-08-30",
    last_seen: "2023-10-28",
    features: ["All-Weather Mats", "Power Liftgate", "Blind Spot Monitor"],
    image_url: PlaceHolderImages.find(p => p.id === 'suv-2')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'suv-2')?.imageHint || ''
  },
  {
    id: 9,
    make: "Honda",
    model: "CR-V",
    trim: "Touring",
    year: 2023,
    price: 42000,
    mileage: 2000,
    transmission: "CVT",
    fuel_type: "Gasoline",
    body_type: "SUV",
    drivetrain: "AWD",
    vin: "2HKRW2H7",
    color: "Black",
    engine_cylinders: 4,
    engine_displacement: "1.5L",
    stock_number: "HCV987",
    condition: "Demo",
    listing_link: "/vehicles/9",
    carfax_link: null,
    dealer_name: "Town Honda",
    province: "Ontario",
    status: "Active",
    created_at: "2023-10-12",
    last_seen: "2023-10-28",
    features: ["Wireless Charging", "Hands-Free Tailgate", "Navigation"],
    image_url: PlaceHolderImages.find(p => p.id === 'suv-2')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'suv-2')?.imageHint || ''
  },
  {
    id: 10,
    make: "Ford",
    model: "Escape",
    trim: "Titanium",
    year: 2019,
    price: 26000,
    mileage: 60000,
    transmission: "Automatic",
    fuel_type: "Gasoline",
    body_type: "SUV",
    drivetrain: "AWD",
    vin: "1FMCU0G9",
    color: "White",
    engine_cylinders: 4,
    engine_displacement: "2.0L",
    stock_number: "FES112",
    condition: "Used",
    listing_link: "/vehicles/10",
    carfax_link: "#",
    dealer_name: "Country Ford",
    province: "Manitoba",
    status: "Active",
    created_at: "2023-08-15",
    last_seen: "2023-10-25",
    features: ["Active Park Assist", "Leather Trim", "Sony Audio"],
    image_url: PlaceHolderImages.find(p => p.id === 'suv-1')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'suv-1')?.imageHint || ''
  },
  {
    id: 11,
    make: "Toyota",
    model: "Corolla",
    trim: "SE",
    year: 2021,
    price: 21000,
    mileage: 45000,
    transmission: "CVT",
    fuel_type: "Gasoline",
    body_type: "Sedan",
    drivetrain: "FWD",
    vin: "5YFBURHE",
    color: "Blue",
    engine_cylinders: 4,
    engine_displacement: "2.0L",
    stock_number: "TC5566",
    condition: "Used",
    listing_link: "/vehicles/11",
    carfax_link: "#",
    dealer_name: "City Toyota",
    province: "Alberta",
    status: "Active",
    created_at: "2023-09-05",
    last_seen: "2023-10-28",
    features: ["Sport Mode", "Toyota Safety Sense 2.0", "18-inch Wheels"],
    image_url: PlaceHolderImages.find(p => p.id === 'sedan-1')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'sedan-1')?.imageHint || ''
  },
  {
    id: 12,
    make: "Honda",
    model: "Accord",
    trim: "Sport",
    year: 2020,
    price: 28000,
    mileage: 40000,
    transmission: "Automatic",
    fuel_type: "Gasoline",
    body_type: "Sedan",
    drivetrain: "FWD",
    vin: "1HGCT1F3",
    color: "Red",
    engine_cylinders: 4,
    engine_displacement: "1.5L",
    stock_number: "HA3344",
    condition: "Used",
    listing_link: "/vehicles/12",
    carfax_link: "#",
    dealer_name: "Town Honda",
    province: "British Columbia",
    status: "Sold",
    created_at: "2023-08-01",
    last_seen: "2023-10-15",
    features: ["Paddle Shifters", "Apple CarPlay", "19-inch Wheels"],
    image_url: PlaceHolderImages.find(p => p.id === 'sedan-2')?.imageUrl || '',
    image_hint: PlaceHolderImages.find(p => p.id === 'sedan-2')?.imageHint || ''
  }
];

export const addVehicle = (vehicle: Omit<Vehicle, 'id'>): Vehicle => {
  const newId = vehicles.length > 0 ? Math.max(...vehicles.map(v => v.id)) + 1 : 1;
  const newVehicle: Vehicle = {
    id: newId,
    ...vehicle,
  };
  vehicles.unshift(newVehicle);
  return newVehicle;
};

export const addVehicles = (newVehiclesData: Omit<Vehicle, 'id'>[]): Vehicle[] => {
  let maxId = vehicles.length > 0 ? Math.max(...vehicles.map(v => v.id)) : 0;
  const vehiclesToAdd: Vehicle[] = newVehiclesData.map((vehicleData) => {
    maxId++;
    return {
      id: maxId,
      ...vehicleData,
    };
  });
  vehicles.unshift(...vehiclesToAdd);
  return vehiclesToAdd;
};


export const getVehicles = async (filters: VehicleFilters): Promise<Vehicle[]> => {
  let filteredVehicles = vehicles;

  if (filters.search) {
    const searchTerm = filters.search.toLowerCase();
    filteredVehicles = filteredVehicles.filter(
      (v) =>
        v.make.toLowerCase().includes(searchTerm) ||
        v.model.toLowerCase().includes(searchTerm) ||
        v.stock_number.toLowerCase().includes(searchTerm) ||
        v.vin.toLowerCase().includes(searchTerm)
    );
  }

  if (filters.make) filteredVehicles = filteredVehicles.filter((v) => v.make === filters.make);
  if (filters.model) filteredVehicles = filteredVehicles.filter((v) => v.model === filters.model);
  if (filters.trim) filteredVehicles = filteredVehicles.filter((v) => v.trim === filters.trim);
  if (filters.transmission) filteredVehicles = filteredVehicles.filter((v) => v.transmission === filters.transmission);
  if (filters.fuelType) filteredVehicles = filteredVehicles.filter((v) => v.fuel_type === filters.fuelType);
  if (filters.bodyType) filteredVehicles = filteredVehicles.filter((v) => v.body_type === filters.bodyType);
  if (filters.drivetrain) filteredVehicles = filteredVehicles.filter((v) => v.drivetrain === filters.drivetrain);
  if (filters.condition) filteredVehicles = filteredVehicles.filter((v) => v.condition === filters.condition);
  if (filters.province) filteredVehicles = filteredVehicles.filter((v) => v.province === filters.province);

  if (filters.minYear) filteredVehicles = filteredVehicles.filter((v) => v.year >= parseInt(filters.minYear!, 10));
  if (filters.maxYear) filteredVehicles = filteredVehicles.filter((v) => v.year <= parseInt(filters.maxYear!, 10));
  if (filters.minPrice) filteredVehicles = filteredVehicles.filter((v) => v.price >= parseInt(filters.minPrice!, 10));
  if (filters.maxPrice) filteredVehicles = filteredVehicles.filter((v) => v.price <= parseInt(filters.maxPrice!, 10));
  if (filters.minMileage) filteredVehicles = filteredVehicles.filter((v) => v.mileage >= parseInt(filters.minMileage!, 10));
  if (filters.maxMileage) filteredVehicles = filteredVehicles.filter((v) => v.mileage <= parseInt(filters.maxMileage!, 10));

  if (filters.sortBy) {
    switch (filters.sortBy) {
      case 'make':
        filteredVehicles.sort((a, b) => a.make.localeCompare(b.make));
        break;
      case 'model':
        filteredVehicles.sort((a, b) => a.model.localeCompare(b.model));
        break;
      case 'year-desc':
        filteredVehicles.sort((a, b) => b.year - a.year);
        break;
      case 'year-asc':
        filteredVehicles.sort((a, b) => a.year - b.year);
        break;
      case 'price-asc':
        filteredVehicles.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        filteredVehicles.sort((a, b) => b.price - a.price);
        break;
      case 'mileage-asc':
        filteredVehicles.sort((a, b) => a.mileage - b.mileage);
        break;
      case 'newest':
        filteredVehicles.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
    }
  }

  return filteredVehicles;
};

export const getAllVehicles = async (): Promise<Vehicle[]> => {
  return vehicles;
};


export const getVehicleById = async (id: number): Promise<Vehicle | undefined> => {
  return vehicles.find((v) => v.id === id);
};

export const getFilterOptions = async () => {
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
    if (!trimsByModel[v.model].includes(v.trim)) {
      trimsByModel[v.model].push(v.trim);
    }
  });
   Object.keys(trimsByModel).forEach(model => trimsByModel[model].sort());

  const provinces = [...new Set(vehicles.map(v => v.province))].sort();
  const bodyTypes = [...new Set(vehicles.map(v => v.body_type))].sort();

  const years = vehicles.map(v => v.year);
  const prices = vehicles.map(v => v.price);
  const mileages = vehicles.map(v => v.mileage);

  return {
    makes,
    models: modelsByMake,
    trims: trimsByModel,
    provinces,
    bodyTypes,
    years: { min: Math.min(...years), max: Math.max(...years) },
    prices: { min: Math.min(...prices), max: Math.max(...prices) },
    mileages: { min: Math.min(...mileages), max: Math.max(...mileages) },
  };
};

    