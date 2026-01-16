'use server';

/**
 * @fileOverview Provides an AI-powered inventory analysis tool for vehicle dealers.
 *
 * - analyzeInventory - Analyzes vehicle inventory to identify patterns for faster sales.
 * - AnalyzeInventoryInput - The input type for the analyzeInventory function.
 * - AnalyzeInventoryOutput - The return type for the analyzeInventory function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeInventoryInputSchema = z.object({
  inventoryData: z.string().describe('A JSON string containing an array of vehicle objects, each representing a vehicle in the inventory.'),
});
export type AnalyzeInventoryInput = z.infer<typeof AnalyzeInventoryInputSchema>;

const AnalyzeInventoryOutputSchema = z.object({
  summary: z.string().describe('A detailed analysis of the vehicle inventory, highlighting key patterns, vehicles with the shortest time to sell, and actionable insights to optimize sales.'),
});
export type AnalyzeInventoryOutput = z.infer<typeof AnalyzeInventoryOutputSchema>;

export async function analyzeInventory(input: AnalyzeInventoryInput): Promise<AnalyzeInventoryOutput> {
  return analyzeInventoryFlow(input);
}

const analyzeInventoryPrompt = ai.definePrompt({
  name: 'analyzeInventoryPrompt',
  input: {schema: AnalyzeInventoryInputSchema},
  output: {schema: AnalyzeInventoryOutputSchema},
  prompt: `You are an expert automotive inventory analyst. Analyze the provided vehicle inventory data to identify vehicles with the shortest time to sell and patterns that can help dealers quickly sell other vehicles.

Inventory Data: {{{inventoryData}}}

Provide a summary that includes:
- Key patterns in the data.
- Specific vehicle characteristics or combinations that lead to faster sales.
- Actionable recommendations for optimizing inventory and improving sales.
- Discuss all provinces, and what is selling well in them.

Focus on delivering insights that a dealer can immediately use to make informed decisions.

Ensure the output is well-structured and easy to understand.
`,
});

const analyzeInventoryFlow = ai.defineFlow(
  {
    name: 'analyzeInventoryFlow',
    inputSchema: AnalyzeInventoryInputSchema,
    outputSchema: AnalyzeInventoryOutputSchema,
  },
  async input => {
    try {
      JSON.parse(input.inventoryData);
    } catch (e) {
      throw new Error('Invalid JSON provided in inventoryData: ' + e);
    }

    const {output} = await analyzeInventoryPrompt(input);
    return output!;
  }
);
