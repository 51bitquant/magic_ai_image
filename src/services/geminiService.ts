import { GoogleGenAI } from '@google/genai';

export interface GenerationRequest {
  prompt: string;
  referenceImages?: string[]; // base64 array
  temperature?: number;
  seed?: number;
}

export interface EditRequest {
  instruction: string;
  originalImage: string; // base64
  referenceImages?: string[]; // base64 array
  maskImage?: string; // base64
  temperature?: number;
  seed?: number;
}

export interface SegmentationRequest {
  image: string; // base64
  query: string; // "the object at pixel (x,y)" or "the red car"
}

export class GeminiService {
  private createGenAI(apiKey: string): GoogleGenAI {
    return new GoogleGenAI({ apiKey });
  }

  // Force cache bust - updated at 2025-01-27 15:30
  private version = "2025-01-27-15-30";

  async generateImage(request: GenerationRequest, apiKey: string): Promise<string[]> {
    console.log('🔥 NEW generateImage method called - version:', this.version);
    try {
      if (!apiKey) {
        throw new Error('API key is required');
      }

      const genAI = this.createGenAI(apiKey);
      
      // Build the contents array for the API call
      const contents = [{ text: request.prompt }];
      
      // Add reference images if provided
      if (request.referenceImages && request.referenceImages.length > 0) {
        request.referenceImages.forEach(image => {
          contents.push({
            inlineData: {
              mimeType: "image/png",
              data: image,
            },
          });
        });
      }

      console.log('Attempting API call with contents:', JSON.stringify(contents, null, 2));
      
      // First, let's list available models to see what's actually available
      try {
        console.log('📋 Listing available models...');
        const modelsList = await genAI.models.list();
        console.log('Available models:', JSON.stringify(modelsList, null, 2));
      } catch (listError) {
        console.log('Could not list models:', listError);
      }
      
      // Try different approaches and model names
      const attempts = [
        {
          method: 'generateImages',
          models: [
            "gemini-2.5-flash-image-preview",
            "gemini-2.0-flash-image-preview", 
            "gemini-1.5-flash-image-preview",
            "imagen-3.0-generate-001",
            "imagen-3.0-fast-generate-001"
          ]
        },
        {
          method: 'generateContent',
          models: [
            "gemini-2.5-flash-image-preview",
            "gemini-2.0-flash-image-preview",
            "gemini-1.5-flash-image-preview"
          ]
        }
      ];
      
      let lastError = null;
      
      for (const attempt of attempts) {
        for (const modelName of attempt.models) {
          try {
            console.log(`🔄 Trying ${attempt.method} with model: ${modelName}`);
            
            let response;
            if (attempt.method === 'generateImages') {
              response = await genAI.models.generateImages({
                model: modelName,
                contents: contents,
              });
            } else {
              response = await genAI.models.generateContent({
                model: modelName,
                contents: contents,
              });
            }
            
            console.log(`✅ Success with ${attempt.method} and model: ${modelName}`);
            return await this.processImageResponse(response);
          } catch (error) {
            console.log(`❌ Failed with ${attempt.method} and model ${modelName}:`, error);
            lastError = error;
            continue;
          }
        }
      }
      
      // If all attempts failed, throw the last error
      throw lastError;
    } catch (error) {
      console.error('Error generating image:', error);
      if (error instanceof Error && error.message.includes('API_KEY_INVALID')) {
        throw new Error('Invalid API key. Please check your Gemini API key and try again.');
      }
      if (error instanceof Error && error.message.includes('not found')) {
        throw new Error('❌ Image Generation Not Available\n\nThis application requires Vertex AI access for image generation, but you\'re using a Google AI Studio API key.\n\n🔧 Solutions:\n• Use Vertex AI with a Google Cloud project\n• Or integrate a different image generation service like DALL-E 3\n\nGoogle AI Studio API keys only support text generation, not image generation.');
      }
      throw new Error('Failed to generate image. Please try again.');
    }
  }

  private async processImageResponse(response: any): Promise<string[]> {
    console.log('Full API response:', JSON.stringify(response, null, 2));
    console.log('Response type:', typeof response);
    console.log('Response keys:', response ? Object.keys(response) : 'response is null/undefined');

    if (!response) {
      throw new Error('API returned null/undefined response');
    }

    if (!response.candidates) {
      console.log('No candidates in response. Available keys:', Object.keys(response));
      throw new Error('No candidates property in API response');
    }

    if (response.candidates.length === 0) {
      throw new Error('Empty candidates array from API');
    }

    const candidate = response.candidates[0];
    console.log('First candidate:', JSON.stringify(candidate, null, 2));
    
    if (!candidate) {
      throw new Error('First candidate is null/undefined');
    }

    if (!candidate.content) {
      console.log('No content in candidate. Available keys:', Object.keys(candidate));
      throw new Error('No content property in candidate');
    }

    if (!candidate.content.parts) {
      console.log('No parts in content. Available keys:', Object.keys(candidate.content));
      throw new Error('No parts property in candidate.content');
    }

    const images: string[] = [];

    // Extract images from response parts
    for (const part of candidate.content.parts) {
      console.log('Processing part:', JSON.stringify(part, null, 2));
      if (part.inlineData) {
        images.push(part.inlineData.data);
      }
    }

    if (images.length === 0) {
      throw new Error('No images returned from API. The model may have returned only text.');
    }

    return images;
  }

  async editImage(request: EditRequest, apiKey: string): Promise<string[]> {
    try {
      if (!apiKey) {
        throw new Error('API key is required');
      }

      const contents = [
        { text: this.buildEditPrompt(request) },
        {
          inlineData: {
            mimeType: "image/png",
            data: request.originalImage,
          },
        },
      ];

      // Add reference images if provided
      if (request.referenceImages && request.referenceImages.length > 0) {
        request.referenceImages.forEach(image => {
          contents.push({
            inlineData: {
              mimeType: "image/png",
              data: image,
            },
          });
        });
      }

      if (request.maskImage) {
        contents.push({
          inlineData: {
            mimeType: "image/png",
            data: request.maskImage,
          },
        });
      }

      const genAI = this.createGenAI(apiKey);
      
      // Use the editImage method for image editing
      const response = await genAI.models.editImage({
        model: "gemini-2.5-flash-image-preview",
        contents: contents,
      });

      if (!response || !response.candidates || response.candidates.length === 0) {
        throw new Error('No candidates returned from API');
      }

      const candidate = response.candidates[0];
      if (!candidate || !candidate.content || !candidate.content.parts) {
        throw new Error('Invalid response structure from API');
      }

      const images: string[] = [];

      for (const part of candidate.content.parts) {
        if (part.inlineData) {
          images.push(part.inlineData.data);
        }
      }

      if (images.length === 0) {
        throw new Error('No images returned from API. The model may have returned only text.');
      }

      return images;
    } catch (error) {
      console.error('Error editing image:', error);
      if (error instanceof Error && error.message.includes('API_KEY_INVALID')) {
        throw new Error('Invalid API key. Please check your Gemini API key and try again.');
      }
      if (error instanceof Error && error.message.includes('only supported by the Vertex AI')) {
        throw new Error('❌ Image Editing Not Available\n\nThis application requires Vertex AI access for image editing, but you\'re using a Google AI Studio API key.\n\n🔧 Solutions:\n• Use Vertex AI with a Google Cloud project and service account\n• Or integrate a different image editing service\n\nGoogle AI Studio API keys only support text generation, not image editing.');
      }
      throw new Error('Failed to edit image. Please try again.');
    }
  }

  async segmentImage(request: SegmentationRequest, apiKey: string): Promise<any> {
    try {
      if (!apiKey) {
        throw new Error('API key is required');
      }

      const prompt = [
        { text: `Analyze this image and create a segmentation mask for: ${request.query}

Return a JSON object with this exact structure:
{
  "masks": [
    {
      "label": "description of the segmented object",
      "box_2d": [x, y, width, height],
      "mask": "base64-encoded binary mask image"
    }
  ]
}

Only segment the specific object or region requested. The mask should be a binary PNG where white pixels (255) indicate the selected region and black pixels (0) indicate the background.` },
        {
          inlineData: {
            mimeType: "image/png",
            data: request.image,
          },
        },
      ];

      const genAI = this.createGenAI(apiKey);
      const response = await genAI.models.generateContent({
        model: "gemini-2.5-flash-image-preview",
        contents: prompt,
      });

      const responseText = response.candidates[0].content.parts[0].text;
      return JSON.parse(responseText);
    } catch (error) {
      console.error('Error segmenting image:', error);
      if (error instanceof Error && error.message.includes('API_KEY_INVALID')) {
        throw new Error('Invalid API key. Please check your Gemini API key and try again.');
      }
      throw new Error('Failed to segment image. Please try again.');
    }
  }

  private buildEditPrompt(request: EditRequest): string {
    const maskInstruction = request.maskImage 
      ? "\n\nIMPORTANT: Apply changes ONLY where the mask image shows white pixels (value 255). Leave all other areas completely unchanged. Respect the mask boundaries precisely and maintain seamless blending at the edges."
      : "";

    return `Edit this image according to the following instruction: ${request.instruction}

Maintain the original image's lighting, perspective, and overall composition. Make the changes look natural and seamlessly integrated.${maskInstruction}

Preserve image quality and ensure the edit looks professional and realistic.`;
  }
}

export const geminiService = new GeminiService();

// Force module refresh - 2025-01-27 15:30
console.log('🔄 GeminiService module loaded at:', new Date().toISOString());