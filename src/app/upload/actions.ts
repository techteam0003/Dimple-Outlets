
"use server";

import { revalidatePath } from "next/cache";
import type { Vehicle } from "@/types";

export async function addVehicleAction(prevState: any, formData: FormData) {
  const make = formData.get("make");
  const model = formData.get("model");
  const year = formData.get("year");

  // Basic validation
  if (!make || !model || !year) {
    return {
      message: "Make, Model, and Year are required.",
      error: true,
      success: false,
    };
  }
  
  const newVehicle = {
    make,
    model,
    year,
    price: formData.get("price"),
    vin: formData.get("vin"),
    stock_number: formData.get("stock_number"),
    features: formData.get("features")?.toString().split(',').map(f => f.trim()),
  };

  // In a real app, you would add this to a database.
  console.log("Processing vehicle for addition:", newVehicle);

  revalidatePath("/");
  
  return {
    message: `Successfully processed ${year} ${make} ${model}. In a real app, this would be saved to your inventory.`,
    error: false,
    success: true,
  };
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
      const vehicles: Partial<Vehicle>[] = JSON.parse(text);

      if (!Array.isArray(vehicles)) {
        return { message: "Invalid JSON format. Expected an array of vehicles.", error: true, success: false };
      }
      
      // In a real app, this data would be saved to a database.
      console.log(`Successfully parsed ${vehicles.length} vehicles from ${file.name}.`);
      
      revalidatePath('/');
      
      return {
          message: `File imported successfully. Found ${vehicles.length} vehicles in ${file.name}. In a real app, this data would be saved to your inventory.`,
          error: false,
          success: true,
      }
    } catch (e: any) {
      console.error(e);
      return { message: `Error processing file: ${e.message}`, error: true, success: false };
    }
}
