'use server';
/**
 * @fileOverview A Genkit flow for suggesting album names based on uploaded media.
 *
 * - suggestAlbumName - A function that handles the album name suggestion process.
 * - SuggestAlbumNameInput - The input type for the suggestAlbumName function.
 * - SuggestAlbumNameOutput - The return type for the suggestAlbumName function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {Part} from '@genkit-ai/core';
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
    .describe('An array of media files (images or videos) to analyze.'),
});
export type SuggestAlbumNameInput = z.infer<typeof SuggestAlbumNameInputSchema>;

const SuggestAlbumNameOutputSchema = z.object({
  albumName: z
    .string()
    .describe(
      'A suggested contextual album name based on the themes, locations, or activities present in the media.'
    ),
});
export type SuggestAlbumNameOutput = z.infer<typeof SuggestAlbumNameOutputSchema>;

/**
 * Suggests an album name by analyzing the provided media files.
 * @param input - The input containing an array of media files (images or videos).
 * @returns A promise that resolves to an object containing the suggested album name.
 */
export async function suggestAlbumName(input: SuggestAlbumNameInput): Promise<SuggestAlbumNameOutput> {
  return suggestAlbumNameFlow(input);
}

// Define a prompt object for the textual instructions to leverage Genkit's prompt management.
const albumNameInstructionPrompt = ai.definePrompt({
  name: 'suggestAlbumNameInstruction',
  input: { schema: z.object({}) }, // No direct media input for this text-only prompt part
  output: { schema: z.string() }, // Expected output is just the instruction text
  prompt: `You are an AI assistant specialized in organizing media for artists. Your task is to analyze the provided media files (images or videos) and suggest a concise, contextual album name.

    The name should reflect common themes, locations, activities, or visual styles present across the media.
    If multiple files are provided, analyze them as a group to find a unifying theme.
    The suggested name should be in title case (e.g., "Night Street Outfit", "Beach Sunset Session").
    Respond with ONLY the suggested album name, nothing else. Do not include any introductory or concluding remarks.`,
});

const suggestAlbumNameFlow = ai.defineFlow(
  {
    name: 'suggestAlbumNameFlow',
    inputSchema: SuggestAlbumNameInputSchema,
    outputSchema: SuggestAlbumNameOutputSchema,
  },
  async (input) => {
    // Get the textual instructions from the defined prompt.
    const instructionText = (await albumNameInstructionPrompt({})).output;

    // Construct the multi-modal prompt parts dynamically.
    const promptParts: Part[] = [{ text: instructionText! }];

    for (const mediaItem of input.media) {
      promptParts.push({
        media: { url: mediaItem.url, contentType: mediaItem.contentType },
      });
    }

    // Call a vision-capable model with the multi-modal prompt.
    const {output} = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-image'), // Use a model capable of analyzing images and text
      prompt: promptParts,
      config: {
        // Optionally add safety settings if needed for this use case
        safetySettings: [
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
        ],
      },
    });

    const albumName = output?.text?.trim() || 'Untitled Album';

    return { albumName };
  }
);
