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
  prompt: `You are an AI assistant that suggests descriptive filenames for images.

Analyze the provided image and generate a concise, descriptive filename based on its visual content.
Consider elements such as clothing or outfit, dominant colors, environment or location, and prominent objects in the image.

The filename must adhere to the following format:
- all lowercase letters
- use underscores (_) instead of spaces
- end with a common image extension (e.g., .jpg, .png, .webp)

Example formats:
- black_jacket_city_night.jpg
- white_dress_beach_sunset.png
- red_shirt_guitar_stage.webp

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
