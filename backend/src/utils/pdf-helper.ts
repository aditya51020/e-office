import { PDFDocument } from 'pdf-lib';
import * as fs from 'fs/promises';
import { isAbsolute, join } from 'path';

/**
 * Extracts the total number of pages from a PDF file.
 * @param filePath Path to the PDF file (absolute or relative to process.cwd())
 * @returns Total pages or 0 if error/not a PDF
 */
export async function getPdfPageCount(filePath: string): Promise<number> {
  try {
    const fullPath = isAbsolute(filePath) ? filePath : join(process.cwd(), filePath);
    
    // Check if it's a PDF by extension first to avoid loading binary if not needed
    if (!filePath.toLowerCase().endsWith('.pdf')) {
      return 0;
    }

    const data = await fs.readFile(fullPath);
    const pdfDoc = await PDFDocument.load(data, { 
      ignoreEncryption: true,
      throwOnInvalidObject: false 
    });
    
    return pdfDoc.getPageCount();
  } catch (error) {
    console.error(`[PdfHelper] Error reading page count for ${filePath}:`, error.message);
    return 0;
  }
}
