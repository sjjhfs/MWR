'use server';
/**
 * @fileOverview A Genkit flow for removing watermarks from an image using AI.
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
          { text: 'You are an expert image editor. Analyze this image and remove all watermarks, logos, signatures, timestamps, or text overlays. Use high-quality generative inpainting to reconstruct the background behind these marks, ensuring the texture, lighting, and colors match the surrounding areas perfectly. The final output must be a clean, high-resolution image without any visible artifacts or remaining text. Output only the final image.' },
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
      if (error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED')) {
        return { error: 'AI_QUOTA_EXCEEDED' };
      }
      return { error: error.message || 'UNKNOWN_ERROR' };
    }
  }
);
