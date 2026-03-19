'use server';
/**
 * @fileOverview This file implements a Genkit flow that suggests a descriptive filename for an uploaded image.
 *
 * - suggestImageFilename - A function that analyzes an image and suggests a filename.
 * - SuggestImageFilenameInput - The input type for the suggestImageFilename function.
 * - SuggestImageFilenameOutput - The return type for the suggestImageFilename function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestImageFilenameInputSchema = z.object({
  imageDataUri: z
    .string()
    .describe(
      "A photo of an image, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type SuggestImageFilenameInput = z.infer<
  typeof SuggestImageFilenameInputSchema
>;

const SuggestImageFilenameOutputSchema = z.object({
  suggestedFilename: z
    .string()
    .describe(
      'A suggested name for the image, 1-3 words focused on outfit, color, and vibe.'
    ),
});
export type SuggestImageFilenameOutput = z.infer<
  typeof SuggestImageFilenameOutputSchema
>;

export async function suggestImageFilename(
  input: SuggestImageFilenameInput
): Promise<SuggestImageFilenameOutput> {
  return suggestImageFilenameFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestImageFilenamePrompt',
  input: {schema: SuggestImageFilenameInputSchema},
  output: {schema: SuggestImageFilenameOutputSchema},
  prompt: `Look at the image and generate one short aesthetic name based on:
1. Outfit type (mesh, bodysuit, lingerie, fantasy costume, leather outfit, etc.)
2. Main color (black, red, pink, emerald, pastel, etc.)
3. Overall vibe (cute, soft, fantasy, bold, elegant, aesthetic, etc.)

Rules:
- The name must be 1–3 words only
- Use terms like "Mesh" instead of "See Through"
- Do NOT use generic names like: New Collection, Photo Set, Folder, Image, Model Photo, or random numbers
- Do NOT write a sentence
- Do NOT explain anything
- Only output the name

Image: {{media url=imageDataUri}}`,
});

const suggestImageFilenameFlow = ai.defineFlow(
  {
    name: 'suggestImageFilenameFlow',
    inputSchema: SuggestImageFilenameInputSchema,
    outputSchema: SuggestImageFilenameOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    const rawName = output?.suggestedFilename || 'Aesthetic Asset';
    
    // Clean up and format as a filename-friendly string
    const formatted = rawName
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, '_');
      
    return { suggestedFilename: `${formatted}.jpg` };
  }
);
