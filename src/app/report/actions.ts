"use server";

import { analyzeInventory } from "@/ai/flows/inventory-analysis-report";
import type { Vehicle } from "@/types";

export async function generateReportAction(
  prevState: any,
  formData: FormData
) {
  const vehiclesData = formData.get("vehicles") as string;
  if (!vehiclesData) {
    return {
      message: "No vehicle data provided.",
      report: null,
      error: true,
    };
  }
  
  try {
    const result = await analyzeInventory({ inventoryData: vehiclesData });
    return {
      message: "Report generated successfully.",
      report: result.summary,
      error: false,
    };
  } catch (e: any) {
    return {
      message: "Failed to generate report.",
      report: null,
      error: e.message || "An unknown error occurred.",
    };
  }
}
