'use server';
/**
 * @fileOverview This file implements a Genkit flow that suggests descriptive filenames for an uploaded image.
 * 
 * It focuses strictly on outfit details: color, material, and style.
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
      'The primary suggested name for the image, following material and design constraints.'
    ),
  categories: z.object({
    simple: z.array(z.string()).describe('Short simple names.'),
    materialFocused: z.array(z.string()).describe('Names focused on fabric and material.'),
    visualVibe: z.array(z.string()).describe('Names focused on the visual design and vibe.'),
  }).optional(),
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
  prompt: `Analyze the outfit in the provided image. Generate 5 unique, short, and simple names based strictly on the clothing's color, material, and design elements (e.g., black mesh top, white oversized hoodie, ruffles, lace, specific shapes, or fabric type).

Constraints:
- Focus ONLY on clothing details (color, material, style, fashion elements).
- Ignore any NSFW or sensitive content.
- Describe the outfit in a neutral and respectful way.
- Avoid generic brand-like names (e.g., 'Aesthetic Union').
- Focus on descriptive keywords.
- Categorize the names by 'Simple', 'Material-Focused', and 'Visual Vibe'.
- Keep each name under 3 words.
- Use 'Mesh' instead of 'See Through'.

Image: {{media url=imageDataUri}}`,
});

const suggestImageFilenameFlow = ai.defineFlow(
  {
    name: 'suggestImageFilenameFlow',
    inputSchema: SuggestImageFilenameInputSchema,
    outputSchema: SuggestImageFilenameOutputSchema,
  },
  async input => {
    try {
      const {output} = await prompt(input);
      
      // Pick the most descriptive one (usually materialFocused[0]) as the primary suggestedFilename
      const primarySuggestion = output?.categories?.materialFocused?.[0] || output?.suggestedFilename || 'fashion_asset';
      
      // Clean up and format as a filename-friendly string
      const formatted = primarySuggestion
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s]/g, '')
        .replace(/\s+/g, '_');
        
      return { 
        suggestedFilename: `${formatted}.jpg`,
        categories: output?.categories 
      };
    } catch (error) {
      console.error('AI suggestImageFilename error:', error);
      return { suggestedFilename: 'asset_upload.jpg' };
    }
  }
);
