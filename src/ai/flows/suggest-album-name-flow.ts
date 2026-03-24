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
      'A suggested unifying aesthetic Union name based on materials and design.'
    ),
  categories: z.object({
    simple: z.array(z.string()),
    materialFocused: z.array(z.string()),
    visualVibe: z.array(z.string()),
  }).optional(),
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
            text: `Analyze the outfits in the provided images collectively. Generate one clear, short unifying "Union Name" that represents the overall style or theme of the entire collection. 

Focus strictly on common clothing color, material, and design elements (ruffles, lace, specific shapes, or fabric type).

Constraints:
- Focus ONLY on clothing details (color, material, style, fashion elements).
- Ignore any NSFW or sensitive content.
- Describe the style in a neutral and respectful way.
- Avoid generic brand-like names.
- Focus on descriptive keywords.
- Categorize the names by 'Simple', 'Material-Focused', and 'Visual Vibe'.
- Keep each name under 3 words.
- Use 'Mesh' instead of 'See Through'.`
          },
          ...input.media.map(m => ({ media: { url: m.url, contentType: m.contentType } }))
        ],
        output: {
          schema: SuggestAlbumNameOutputSchema
        },
        config: {
          safetySettings: [
            { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
            { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_NONE' }
          ],
        },
      });

      const res = output as SuggestAlbumNameOutput;
      const albumName = res?.categories?.materialFocused?.[0] || res?.albumName || 'Unified Material Collection';
      
      return { 
        albumName: albumName.replace(/[^a-zA-Z0-9\s]/g, ''),
        categories: res?.categories
      };
    } catch (error) {
      console.error('Genkit suggestAlbumNameFlow error:', error);
      return { albumName: 'Material Collection' };
    }
  }
);
