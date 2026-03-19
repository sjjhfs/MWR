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
      'A suggested unifying aesthetic Union name, 1-3 words.'
    ),
});
export type SuggestAlbumNameOutput = z.infer<typeof SuggestAlbumNameOutputSchema>;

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
            text: `Look at the images and generate one short aesthetic Union name based on:
1. Common Outfit type (mesh, bodysuit, lingerie, leather, etc.)
2. Dominant color (black, red, pink, emerald, pastel, etc.)
3. Overall vibe (cute, soft, fantasy, bold, elegant, aesthetic, etc.)

Rules:
- The name must be 1–3 words only
- Use terms like "Mesh" instead of "See Through"
- Do NOT use generic names like: New Collection, Photo Set, Folder, Image, Model Photo, or random numbers
- Do NOT write a sentence
- Do NOT explain anything
- Only output the name`
          },
          ...input.media.map(m => ({ media: { url: m.url, contentType: m.contentType } }))
        ],
        config: {
          safetySettings: [
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
          ],
        },
      });

      const albumName = output?.text?.trim() || 'Aesthetic Union';
      return { albumName: albumName.replace(/[^a-zA-Z0-9\s]/g, '') };
    } catch (error) {
      console.error('Genkit suggestAlbumNameFlow error:', error);
      return { albumName: 'Aesthetic Union' };
    }
  }
);
