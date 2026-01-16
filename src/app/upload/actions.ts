"use server";

import { revalidatePath } from "next/cache";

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
  
  // In a real app, you would add this to a database.
  console.log("Adding vehicle:", {
    make,
    model,
    year,
    price: formData.get("price"),
    vin: formData.get("vin"),
    stock_number: formData.get("stock_number"),
    features: formData.get("features"),
  });

  revalidatePath("/");
  
  return {
    message: `Successfully added ${year} ${make} ${model}.`,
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

    console.log(`Processing file: ${file.name}`);
    // In a real app, you would parse the file and save the data.

    revalidatePath('/');
    
    return {
        message: `File imported successfully. Vehicle data from ${file.name} is now available.`,
        error: false,
        success: true,
    }
}
