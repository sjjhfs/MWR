'use server';
/**
 * @fileOverview A professional-grade Genkit flow for removing watermarks and complex overlays using AI.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const RemoveWatermarkInputSchema = z.object({
  imageDataUri: z
    .string()
    .describe(
      "The image to process, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
});
export type RemoveWatermarkInput = z.infer<typeof RemoveWatermarkInputSchema>;

const RemoveWatermarkOutputSchema = z.object({
  processedImageDataUri: z
    .string()
    .optional()
    .describe('The cleaned image as a base64 data URI.'),
  error: z
    .string()
    .optional()
    .describe('Error code or message if the removal failed.'),
});
export type RemoveWatermarkOutput = z.infer<typeof RemoveWatermarkOutputSchema>;

export async function removeWatermark(input: RemoveWatermarkInput): Promise<RemoveWatermarkOutput> {
  return removeWatermarkFlow(input);
}

const removeWatermarkFlow = ai.defineFlow(
  {
    name: 'removeWatermarkFlow',
    inputSchema: RemoveWatermarkInputSchema,
    outputSchema: RemoveWatermarkOutputSchema,
  },
  async (input) => {
    try {
      const { media } = await ai.generate({
        model: 'googleai/gemini-2.5-flash-image',
        prompt: [
          { media: { url: input.imageDataUri } },
          { text: `You are a world-class professional photo editor and AI inpainting specialist. 

TASK:
Identify and permanently remove all watermarks, logos, semi-transparent stamps, tiled text patterns, signatures, dates, or graphical overlays from this image.

PROCESS:
1. Scan the entire image for repetitive patterns or low-opacity text (watermarks).
2. Identify any central or corner stamps/logos.
3. Perform high-fidelity generative inpainting to reconstruct the background behind these artifacts.
4. Match the grain, lighting, color gradients, and textures of the surrounding pixels exactly.
5. Ensure there are no "ghosting" artifacts, blurs, or leftover text fragments.

Output ONLY the final cleaned high-resolution image. Do not include any text, reasoning, or meta-data in your output.` },
        ],
        config: {
          responseModalities: ['TEXT', 'IMAGE'],
        },
      });

      if (!media) {
        throw new Error('No media returned from AI');
      }

      return {
        processedImageDataUri: media.url,
      };
    } catch (error: any) {
      console.error('Remove Watermark AI Error:', error);
      if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
        return { error: 'AI_QUOTA_EXCEEDED' };
      }
      return { error: error.message || 'UNKNOWN_ERROR' };
    }
  }
);
