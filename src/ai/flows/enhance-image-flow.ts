'use server';
/**
 * @fileOverview A Genkit flow for enhancing an image using AI.
 *
 * - enhanceImage - A function that enhances an image's quality and detail.
 * - EnhanceImageInput - The input type for the enhanceImage function.
 * - EnhanceImageOutput - The return type for the enhanceImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const EnhanceImageInputSchema = z.object({
  imageDataUri: z
    .string()
    .describe(
      "The image to enhance, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type EnhanceImageInput = z.infer<typeof EnhanceImageInputSchema>;

const EnhanceImageOutputSchema = z.object({
  enhancedImageDataUri: z
    .string()
    .optional()
    .describe('The enhanced image as a base64 data URI.'),
  error: z
    .string()
    .optional()
    .describe('Error code or message if the enhancement failed.'),
});
export type EnhanceImageOutput = z.infer<typeof EnhanceImageOutputSchema>;

export async function enhanceImage(input: EnhanceImageInput): Promise<EnhanceImageOutput> {
  return enhanceImageFlow(input);
}

const enhanceImageFlow = ai.defineFlow(
  {
    name: 'enhanceImageFlow',
    inputSchema: EnhanceImageInputSchema,
    outputSchema: EnhanceImageOutputSchema,
  },
  async (input) => {
    try {
      const { media } = await ai.generate({
        model: 'googleai/gemini-2.5-flash-image',
        prompt: [
          { media: { url: input.imageDataUri } },
          { text: 'Enhance this image. Improve resolution, lighting, clarity and detail while keeping the subject exactly the same. Output the final high-quality image.' },
        ],
        config: {
          responseModalities: ['TEXT', 'IMAGE'],
        },
      });

      if (!media) {
        throw new Error('No media returned from AI');
      }

      return {
        enhancedImageDataUri: media.url,
      };
    } catch (error: any) {
      // Return structured error instead of throwing to prevent Next.js error screen
      if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
        return { error: 'AI_QUOTA_EXCEEDED' };
      }
      return { error: error.message || 'UNKNOWN_ERROR' };
    }
  }
);
