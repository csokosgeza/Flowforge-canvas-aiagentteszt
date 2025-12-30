import Tesseract from 'tesseract.js';

export interface OCRResult {
  text: string;
  confidence: number;
}

class OCRService {
  private worker: Tesseract.Worker | null = null;
  private currentLanguage: string = 'eng';

  async initializeWorker(language: string = 'eng'): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
    }

    this.worker = await Tesseract.createWorker(language);
    this.currentLanguage = language;
  }

  async recognizeText(
    image: string,
    language: string = 'eng',
    onProgress?: (progress: number) => void
  ): Promise<OCRResult> {
    if (!this.worker || this.currentLanguage !== language) {
      await this.initializeWorker(language);
    }

    try {
      // Create a new worker for this recognition with logger
      const tempWorker = await Tesseract.createWorker(language, 1, {
        logger: (m: any) => {
          if (m.status === 'recognizing text' && onProgress) {
            onProgress(Math.round(m.progress * 100));
          }
        }
      });

      const result = await tempWorker.recognize(image);

      // Clean up temp worker
      await tempWorker.terminate();

      return {
        text: result.data.text,
        confidence: result.data.confidence
      };
    } catch (error) {
      console.error('OCR recognition failed:', error);
      throw error;
    }
  }

  async terminate(): Promise<void> {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
    }
  }
}

export const ocrService = new OCRService();
