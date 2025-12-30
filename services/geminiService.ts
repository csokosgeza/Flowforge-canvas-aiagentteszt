// Gemini AI Service for NeuroFlow Canvas
import * as genai from '@google/genai';
import type {
  GenerateTextOptions,
  GenerateTextResult,
  AnalyzeVisionOptions,
  AnalyzeVisionResult,
  GenerateImageOptions,
  GenerateImageResult,
  GenerateDocxOptions,
  GenerateDocxResult,
  FileData,
  AspectRatio
} from '../types';

// Initialize Gemini client
let geminiClient: any = null;

export function initializeGemini(apiKey: string) {
  geminiClient = new (genai as any).GoogleGenerativeAI(apiKey);
}

function getClient(): any {
  if (!geminiClient) {
    throw new Error('Gemini client not initialized. Please provide an API key.');
  }
  return geminiClient;
}

// Model constants
const TEXT_MODEL = 'gemini-3-flash-preview';
const VISION_MODEL = 'gemini-3-flash-preview';
const IMAGE_MODEL_FAST = 'gemini-2.5-flash-image';
const IMAGE_MODEL_QUALITY = 'gemini-3-pro-image-preview';
const DOCX_MODEL = 'gemini-3-flash-preview';

/**
 * Generate text with optional web search grounding
 */
export async function generateText(
  prompt: string,
  options: GenerateTextOptions = {}
): Promise<GenerateTextResult> {
  const client = getClient();
  const model = client.getGenerativeModel({ 
    model: TEXT_MODEL,
    ...(options.useSearch && {
      tools: [{ googleSearch: {} }]
    })
  });

  const result = await model.generateContent(prompt);
  const response = result.response;
  const text = response.text();

  // Extract sources if search was used
  let sources;
  if (options.useSearch && response.candidates?.[0]?.groundingMetadata?.searchEntry) {
    sources = response.candidates[0].groundingMetadata.searchEntry.map((entry: any) => ({
      title: entry.title || '',
      url: entry.uri || '',
      snippet: entry.snippet || ''
    }));
  }

  return { text, sources };
}

/**
 * Analyze vision (image or PDF)
 */
export async function analyzeVision(
  image: string | FileData,
  prompt: string
): Promise<AnalyzeVisionResult> {
  const client = getClient();
  const model = client.getGenerativeModel({ model: VISION_MODEL });

  // Prepare image data
  let imageData: { inlineData: { data: string; mimeType: string } };
  
  if (typeof image === 'string') {
    // Assume base64 string
    const mimeType = image.startsWith('data:image') 
      ? image.match(/data:([^;]+)/)?.[1] || 'image/png'
      : 'image/png';
    const base64Data = image.includes('base64,') 
      ? image.split('base64,')[1] 
      : image;
    imageData = { inlineData: { data: base64Data, mimeType } };
  } else {
    // FileData object
    imageData = { inlineData: { data: image.base64, mimeType: image.mimeType } };
  }

  const result = await model.generateContent([prompt, imageData]);
  const text = result.response.text();

  return { text };
}

/**
 * Generate image with aspect ratio and optional image-to-image
 */
export async function generateImage(
  prompt: string,
  options: GenerateImageOptions = {}
): Promise<GenerateImageResult> {
  const client = getClient();
  
  // Choose model based on search requirement
  const modelName = options.useSearch ? IMAGE_MODEL_QUALITY : IMAGE_MODEL_FAST;
  const model = client.getGenerativeModel({ 
    model: modelName,
    ...(options.useSearch && {
      tools: [{ googleSearch: {} }]
    })
  });

  // Build content parts
  const parts: any[] = [{ text: prompt }];

  // Add aspect ratio to prompt
  if (options.aspectRatio) {
    parts[0].text = `Generate an image with aspect ratio ${options.aspectRatio}. ${prompt}`;
  }

  // Add optional image for image-to-image
  if (options.optionalImage) {
    const mimeType = options.optionalImage.startsWith('data:image')
      ? options.optionalImage.match(/data:([^;]+)/)?.[1] || 'image/png'
      : 'image/png';
    const base64Data = options.optionalImage.includes('base64,')
      ? options.optionalImage.split('base64,')[1]
      : options.optionalImage;
    
    parts.push({
      inlineData: { data: base64Data, mimeType }
    });
  }

  const result = await model.generateContent(parts);
  const response = result.response;

  // Extract image from response
  let imageBase64 = '';
  if (response.candidates?.[0]?.content?.parts) {
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData?.data) {
        imageBase64 = `data:${part.inlineData.mimeType || 'image/png'};base64,${part.inlineData.data}`;
        break;
      }
    }
  }

  if (!imageBase64) {
    throw new Error('No image generated in response');
  }

  return { image: imageBase64 };
}

/**
 * Generate DOCX document from sources
 */
export async function generateDocx(
  prompt: string,
  options: GenerateDocxOptions = {}
): Promise<GenerateDocxResult> {
  const client = getClient();
  const model = client.getGenerativeModel({ model: DOCX_MODEL });

  // Build content with multimodal parts
  const parts: any[] = [{ text: prompt }];

  // Add text content
  if (options.text) {
    parts.push({ text: `\n\nContent to process:\n${options.text}` });
  }

  // Add images as inline data
  if (options.images && options.images.length > 0) {
    for (const img of options.images) {
      parts.push({
        inlineData: { data: img.base64, mimeType: img.mimeType }
      });
    }
  }

  // Add PDFs as inline data
  if (options.pdfs && options.pdfs.length > 0) {
    for (const pdf of options.pdfs) {
      parts.push({
        inlineData: { data: pdf.base64, mimeType: pdf.mimeType }
      });
    }
  }

  const result = await model.generateContent(parts);
  const text = result.response.text();

  // Parse the AI response to extract document structure
  // This will be processed by the DocxComposerNode to create the actual DOCX
  // For now, we return the text which will be used to generate the document
  const docxContent = parseDocxStructure(text);

  return { docx: docxContent };
}

/**
 * Parse AI response into DOCX structure
 * This is a simplified parser - in production, you'd want more sophisticated parsing
 */
function parseDocxStructure(text: string): Uint8Array {
  // This is a placeholder - actual DOCX generation will be done in DocxComposerNode
  // using the docx library
  const encoder = new TextEncoder();
  return encoder.encode(text);
}

/**
 * Helper function to convert file to base64
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Helper function to convert base64 to FileData
 */
export function base64ToFileData(base64: string, filename: string): FileData {
  const matches = base64.match(/^data:([^;]+);base64,(.+)$/);
  if (!matches) {
    throw new Error('Invalid base64 string');
  }
  
  return {
    name: filename,
    base64: matches[2],
    mimeType: matches[1]
  };
}

/**
 * Helper function to detect if content is an image
 */
export function isImageContent(content: string): boolean {
  return content.startsWith('data:image/');
}

/**
 * Helper function to detect if content is a PDF
 */
export function isPDFContent(content: string): boolean {
  return content.startsWith('data:application/pdf');
}

/**
 * Helper function to get MIME type from base64
 */
export function getMimeTypeFromBase64(base64: string): string {
  const matches = base64.match(/^data:([^;]+);/);
  return matches ? matches[1] : 'application/octet-stream';
}
