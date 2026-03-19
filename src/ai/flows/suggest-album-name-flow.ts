'use server';
/**
 * @fileOverview A Genkit flow for suggesting a unifying "union" name based on multiple uploaded media files.
 *
 * - suggestAlbumName - A function that handles the collective analysis process.
 * - SuggestAlbumNameInput - The input type for the suggestAlbumName function.
 * - SuggestAlbumNameOutput - The return type for the suggestAlbumName function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {Part} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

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
      'A suggested unifying theme or "union" name that describes the entire collection of media.'
    ),
});
export type SuggestAlbumNameOutput = z.infer<typeof SuggestAlbumNameOutputSchema>;

/**
 * Suggests a unifying "union" name by analyzing a group of media files.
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
      // Construct the multi-modal prompt parts dynamically.
      const promptParts: Part[] = [
        { 
          text: `You are an expert at identifying unifying themes across collections of media. 
                 Analyze the provided group of images and videos as a single "Union". 
                 Identify the most prominent common theme, location, or activity.
                 
                 Provide a single, concise name (2-4 words) that represents this Union.
                 Example: "Beach Sunset Session", "Urban Streetwear Editorial", "Midnight Studio Rehearsal".
                 
                 Respond with ONLY the name. No punctuation or extra text.`
        }
      ];

      for (const mediaItem of input.media) {
        promptParts.push({
          media: { url: mediaItem.url, contentType: mediaItem.contentType },
        });
      }

      const {output} = await ai.generate({
        model: googleAI.model('gemini-2.5-flash-image'),
        prompt: promptParts,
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
