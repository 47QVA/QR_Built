/** Minimum foreground/background contrast ratio below which a QR code risks not scanning reliably. */
export const MIN_SCAN_CONTRAST_RATIO = 3;

function hexToLinearChannel(value: number): number {
    const srgb = value / 255;
    return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

function relativeLuminance(hex: string): number {
    const normalized = hex.replace('#', '');
    const r = parseInt(normalized.substring(0, 2), 16);
    const g = parseInt(normalized.substring(2, 4), 16);
    const b = parseInt(normalized.substring(4, 6), 16);
    const [lr, lg, lb] = [r, g, b].map(hexToLinearChannel);
    return 0.2126 * lr + 0.7152 * lg + 0.0722 * lb;
}

/** WCAG-style contrast ratio (1 to 21) between two hex colors. */
export function contrastRatio(hexA: string, hexB: string): number {
    const lumA = relativeLuminance(hexA);
    const lumB = relativeLuminance(hexB);
    const lighter = Math.max(lumA, lumB);
    const darker = Math.min(lumA, lumB);
    return (lighter + 0.05) / (darker + 0.05);
}

export function isLowScanContrast(foreground: string, background: string): boolean {
    return contrastRatio(foreground, background) < MIN_SCAN_CONTRAST_RATIO;
}
