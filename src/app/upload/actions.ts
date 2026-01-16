
"use server";

import { revalidatePath } from "next/cache";
import type { Vehicle } from "@/types";
import { addVehicle, addVehicles } from "@/lib/data";

export async function addVehicleAction(prevState: any, formData: FormData) {
  const make = formData.get("make") as string;
  const model = formData.get("model") as string;
  const year = parseInt(formData.get("year") as string, 10);

  if (!make || !model || !year) {
    return {
      message: "Make, Model, and Year are required.",
      error: true,
      success: false,
    };
  }
  
  try {
    const newVehicleData: Omit<Vehicle, 'id'> = {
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

    addVehicle(newVehicleData);

    revalidatePath("/");
    
    return {
      message: `Successfully added ${year} ${make} ${model}.`,
      error: false,
      success: true,
    };
  } catch (e: any) {
    return {
      message: `Error adding vehicle: ${e.message}`,
      error: true,
      success: false,
    };
  }
}

export async function importDataAction(prevState: any, formData: FormData) {
    const file = formData.get('dropzone-file') as File;

    if (!file || file.size === 0) {
        return {
            message: "Please select a file.",
            error: true,
            success: false,
        }
    }

    if (!file.type.includes('json') && !file.name.endsWith('.json')) {
      return { message: "Only JSON files are supported for now.", error: true, success: false };
    }

    try {
      const text = await file.text();
      const vehiclesFromFile: Partial<Vehicle>[] = JSON.parse(text);

      if (!Array.isArray(vehiclesFromFile)) {
        return { message: "Invalid JSON format. Expected an array of vehicles.", error: true, success: false };
      }
      
      const newVehicles: Omit<Vehicle, 'id'>[] = vehiclesFromFile.map(v => ({
        make: v.make || 'Unknown',
        model: v.model || 'Unknown',
        year: v.year || new Date().getFullYear(),
        price: v.price || 0,
        vin: v.vin || `VIN${Date.now()}`,
        stock_number: v.stock_number || `SN${Date.now()}`,
        features: v.features || [],
        trim: v.trim || 'Base',
        mileage: v.mileage || 0,
        transmission: v.transmission || 'Automatic',
        fuel_type: v.fuel_type || 'Gasoline',
        body_type: v.body_type || 'Sedan',
        drivetrain: v.drivetrain || 'FWD',
        color: v.color || 'Black',
        engine_cylinders: v.engine_cylinders || 4,
        engine_displacement: v.engine_displacement || '2.0L',
        condition: v.condition || 'Used',
        listing_link: v.listing_link || '#',
        carfax_link: v.carfax_link || null,
        dealer_name: v.dealer_name || 'DriveYard',
        province: v.province || 'Ontario',
        status: v.status || 'Active',
        created_at: v.created_at || new Date().toISOString(),
        last_seen: v.last_seen || new Date().toISOString(),
        image_url: v.image_url || 'https://picsum.photos/seed/fallback/600/400',
        image_hint: v.image_hint || 'car placeholder',
      }));

      addVehicles(newVehicles);
      
      revalidatePath('/');
      
      return {
          message: `File imported successfully. Found and added ${newVehicles.length} vehicles.`,
          error: false,
          success: true,
      }
    } catch (e: any) {
      console.error(e);
      return { message: `Error processing file: ${e.message}`, error: true, success: false };
    }
}

    