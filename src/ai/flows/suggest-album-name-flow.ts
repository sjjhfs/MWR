'use server';
/**
 * @fileOverview A Genkit flow for suggesting a unifying "Union" name based on multiple uploaded media files.
 *
 * - suggestAlbumName - A function that handles the collective analysis process.
 * - SuggestAlbumNameInput - The input type for the suggestAlbumName function.
 * - SuggestAlbumNameOutput - The return type for the suggestAlbumName function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestAlbumNameInputSchema = z.object({
  media: z
    .array(
      z.object({
        url: z
          .string()
          .describe(
            "A media file (image or video), as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
          ),
        contentType: z.string().describe('The MIME type of the media file.'),
      })
    )
    .describe('An array of media files (images or videos) to analyze collectively.'),
});
export type SuggestAlbumNameInput = z.infer<typeof SuggestAlbumNameInputSchema>;

const SuggestAlbumNameOutputSchema = z.object({
  albumName: z
    .string()
    .describe(
      'A suggested unifying theme or "Union" name that describes the entire collection of media.'
    ),
});
export type SuggestAlbumNameOutput = z.infer<typeof SuggestAlbumNameOutputSchema>;

/**
 * Suggests a unifying "Union" name by analyzing a group of media files.
 * @param input - The input containing an array of media files.
 * @returns A promise that resolves to an object containing the suggested collective name.
 */
export async function suggestAlbumName(input: SuggestAlbumNameInput): Promise<SuggestAlbumNameOutput> {
  return suggestAlbumNameFlow(input);
}

const suggestAlbumNameFlow = ai.defineFlow(
  {
    name: 'suggestAlbumNameFlow',
    inputSchema: SuggestAlbumNameInputSchema,
    outputSchema: SuggestAlbumNameOutputSchema,
  },
  async (input) => {
    try {
      const {output} = await ai.generate({
        prompt: [
          {
            text: `You are an expert creative director specializing in fashion editorials.
                   Analyze this group of images as a single cohesive "Union". 
                   Identify the unifying style, outfit coordination, or aesthetic theme.
                   
                   Provide a single, sophisticated name (2-4 words) for this Union.
                   Focus on keywords like: "Aesthetic", "Session", "Editorial", "Vibe", "Concept".
                   
                   Example Themes:
                   - "Midnight Monochrome Editorial"
                   - "Retro Sportswear Session"
                   - "Minimalist Linen Concept"
                   - "Avant-Garde Studio Union"
                   
                   Respond with ONLY the name. No punctuation.`
          },
          ...input.media.map(m => ({ media: { url: m.url, contentType: m.contentType } }))
        ],
        config: {
          safetySettings: [
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
          ],
        },
      });

      const albumName = output?.text?.trim() || 'New Collective';
      return { albumName };
    } catch (error) {
      console.error('Genkit suggestAlbumNameFlow error:', error);
      return { albumName: 'New Collective' };
    }
  }
);
