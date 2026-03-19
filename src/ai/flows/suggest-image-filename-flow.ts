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
      'A suggested filename for the image, in lowercase with underscores instead of spaces, ending with a common image extension like .jpg, .png, or .webp. Example: black_jacket_city_night.jpg'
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
  prompt: `You are a high-end fashion archivist and stylist. 

Analyze the provided image and generate a concise, descriptive filename focused on the outfit and aesthetic. 
Consider:
- Specific garments (e.g., oversized blazer, distressed denim, silk gown)
- Dominant textures and colors
- The overall style "vibe" (e.g., brutalist, minimalist, avant-garde, streetwear)

The filename must be:
- all lowercase
- underscores (_) instead of spaces
- end with a common image extension (.jpg, .png, .webp)

Example outputs:
- charcoal_wool_overcoat_brutalist.jpg
- white_silk_slip_dress_ethereal.png
- neon_puffer_jacket_cyberpunk.webp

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
    return output!;
  }
);
