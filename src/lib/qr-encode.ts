import QRCode from 'qrcode';

export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';

export interface QREncodeOptions {
    foreground: string;
    background: string;
    errorCorrectionLevel: ErrorCorrectionLevel;
}

/** Fixed raster export size (spec: "a sensible default export size like 1024x1024"). */
export const PNG_EXPORT_SIZE = 1024;

export async function generateSVG(text: string, { foreground, background, errorCorrectionLevel }: QREncodeOptions): Promise<string> {
    return QRCode.toString(text, {
        type: 'svg',
        errorCorrectionLevel,
        margin: 2,
        color: { dark: foreground, light: background }
    });
}

export async function generatePNGCanvas(
    text: string,
    { foreground, background, errorCorrectionLevel }: QREncodeOptions,
    size: number = PNG_EXPORT_SIZE
): Promise<HTMLCanvasElement> {
    const canvas = document.createElement('canvas');
    await QRCode.toCanvas(canvas, text, {
        errorCorrectionLevel,
        margin: 2,
        width: size,
        color: { dark: foreground, light: background }
    });
    return canvas;
}

export interface QRModuleMatrix {
    size: number;
    isDark: (row: number, col: number) => boolean;
}

/**
 * Raw module matrix (not a rendered SVG string) so the preview can draw one <rect> per
 * module and stagger their reveal by row for the scan-line signature animation.
 */
export function generateModuleMatrix(text: string, errorCorrectionLevel: ErrorCorrectionLevel): QRModuleMatrix {
    const { modules } = QRCode.create(text, { errorCorrectionLevel });
    return {
        size: modules.size,
        isDark: (row, col) => modules.get(row, col) === 1
    };
}
