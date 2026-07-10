import { contrastRatio, MIN_SCAN_CONTRAST_RATIO } from '../lib/contrast';
import { buildMecardPayload, buildWifiPayload, type WifiEncryption } from '../lib/payload-builders';
import { generateModuleMatrix, generatePNGCanvas, generateSVG, type ErrorCorrectionLevel } from '../lib/qr-encode';

type Mode = 'url' | 'text' | 'wifi' | 'vcard';

const MARGIN_MODULES = 2;
const SWEEP_DURATION_MS = 300;

const modeButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-mode-button]'));
const modePanels = Array.from(document.querySelectorAll<HTMLElement>('[data-mode-panel]'));
const wifiEncButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-wifi-enc-button]'));
const ecButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ec-button]'));

const fieldUrl = document.getElementById('field-url') as HTMLInputElement;
const fieldText = document.getElementById('field-text') as HTMLTextAreaElement;
const fieldWifiSsid = document.getElementById('field-wifi-ssid') as HTMLInputElement;
const fieldWifiPassword = document.getElementById('field-wifi-password') as HTMLInputElement;
const fieldVcardName = document.getElementById('field-vcard-name') as HTMLInputElement;
const fieldVcardPhone = document.getElementById('field-vcard-phone') as HTMLInputElement;
const fieldVcardEmail = document.getElementById('field-vcard-email') as HTMLInputElement;
const fieldVcardOrg = document.getElementById('field-vcard-org') as HTMLInputElement;
const fieldFg = document.getElementById('field-fg') as HTMLInputElement;
const fieldBg = document.getElementById('field-bg') as HTMLInputElement;

const qrSurface = document.getElementById('qr-surface') as HTMLElement;
const contrastWarning = document.getElementById('contrast-warning') as HTMLElement;
const downloadPngButton = document.getElementById('download-png') as HTMLButtonElement;
const downloadSvgButton = document.getElementById('download-svg') as HTMLButtonElement;
const copyImageButton = document.getElementById('copy-image') as HTMLButtonElement;
const copyStatus = document.getElementById('copy-status') as HTMLElement;

let activeMode: Mode = 'url';
let wifiEncryption: WifiEncryption = 'WPA';
let ecLevel: ErrorCorrectionLevel = 'M';
let currentPayload: string | null = null;

function debounce<Args extends unknown[]>(fn: (...args: Args) => void, waitMs: number): (...args: Args) => void {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    return (...args: Args) => {
        if (timeoutId !== undefined) clearTimeout(timeoutId);
        timeoutId = setTimeout(() => fn(...args), waitMs);
    };
}

function buildPayload(): string | null {
    switch (activeMode) {
        case 'url': {
            const value = fieldUrl.value.trim();
            return value === '' ? null : value;
        }
        case 'text': {
            const value = fieldText.value;
            return value.trim() === '' ? null : value;
        }
        case 'wifi': {
            const ssid = fieldWifiSsid.value;
            if (ssid.trim() === '') return null;
            return buildWifiPayload({ ssid, password: fieldWifiPassword.value, encryption: wifiEncryption });
        }
        case 'vcard': {
            const name = fieldVcardName.value;
            const phone = fieldVcardPhone.value;
            const email = fieldVcardEmail.value;
            const org = fieldVcardOrg.value;
            if (![name, phone, email, org].some((value) => value.trim() !== '')) return null;
            return buildMecardPayload({ name, phone, email, org });
        }
    }
}

function buildPreviewSvgMarkup(payload: string): string {
    const matrix = generateModuleMatrix(payload, ecLevel);
    const total = matrix.size + MARGIN_MODULES * 2;
    const fg = fieldFg.value;
    const bg = fieldBg.value;
    const rowDelay = (SWEEP_DURATION_MS / matrix.size).toFixed(2);

    const rects: string[] = [];
    for (let row = 0; row < matrix.size; row++) {
        for (let col = 0; col < matrix.size; col++) {
            if (matrix.isDark(row, col)) {
                rects.push(`<rect class="qr-module" x="${col + MARGIN_MODULES}" y="${row + MARGIN_MODULES}" width="1" height="1" fill="${fg}" style="--row:${row}"/>`);
            }
        }
    }

    qrSurface.style.setProperty('--row-delay', `${rowDelay}ms`);

    return (
        `<svg viewBox="0 0 ${total} ${total}" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="Generated QR code">` +
        `<rect width="${total}" height="${total}" fill="${bg}"/>${rects.join('')}</svg>`
    );
}

function updateContrastWarning(): void {
    const ratio = contrastRatio(fieldFg.value, fieldBg.value);
    contrastWarning.hidden = ratio >= MIN_SCAN_CONTRAST_RATIO;
}

function render(): void {
    updateContrastWarning();
    currentPayload = buildPayload();

    if (currentPayload === null) {
        qrSurface.innerHTML = '<p id="empty-state" class="px-2 text-center text-sm text-(--color-ink)/60">Start typing to generate your QR code</p>';
        downloadPngButton.disabled = true;
        downloadSvgButton.disabled = true;
        copyImageButton.disabled = true;
        return;
    }

    qrSurface.innerHTML = buildPreviewSvgMarkup(currentPayload);
    downloadPngButton.disabled = false;
    downloadSvgButton.disabled = false;
    copyImageButton.disabled = typeof ClipboardItem === 'undefined';
}

const debouncedRender = debounce(render, 250);

function setActiveMode(mode: Mode): void {
    activeMode = mode;
    for (const button of modeButtons) {
        const isActive = button.dataset.mode === mode;
        button.dataset.active = String(isActive);
        button.setAttribute('aria-selected', String(isActive));
    }
    for (const panel of modePanels) {
        panel.hidden = panel.dataset.modePanel !== mode;
    }
    render();
}

function triggerDownload(blobOrUrl: Blob | string, filename: string): void {
    const url = typeof blobOrUrl === 'string' ? blobOrUrl : URL.createObjectURL(blobOrUrl);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    if (typeof blobOrUrl !== 'string') URL.revokeObjectURL(url);
}

modeButtons.forEach((button) => {
    button.addEventListener('click', () => setActiveMode(button.dataset.mode as Mode));
});

wifiEncButtons.forEach((button) => {
    button.addEventListener('click', () => {
        wifiEncryption = button.dataset.enc as WifiEncryption;
        for (const other of wifiEncButtons) {
            const isActive = other === button;
            other.dataset.active = String(isActive);
            other.setAttribute('aria-checked', String(isActive));
        }
        render();
    });
});

ecButtons.forEach((button) => {
    button.addEventListener('click', () => {
        ecLevel = button.dataset.level as ErrorCorrectionLevel;
        for (const other of ecButtons) {
            const isActive = other === button;
            other.dataset.active = String(isActive);
            other.setAttribute('aria-checked', String(isActive));
        }
        render();
    });
});

[fieldUrl, fieldText, fieldWifiSsid, fieldWifiPassword, fieldVcardName, fieldVcardPhone, fieldVcardEmail, fieldVcardOrg].forEach((field) => {
    field.addEventListener('input', debouncedRender);
});

[fieldFg, fieldBg].forEach((field) => {
    field.addEventListener('input', render);
});

downloadPngButton.addEventListener('click', async () => {
    if (currentPayload === null) return;
    const canvas = await generatePNGCanvas(currentPayload, { foreground: fieldFg.value, background: fieldBg.value, errorCorrectionLevel: ecLevel });
    canvas.toBlob((blob) => {
        if (blob) triggerDownload(blob, 'qr-code.png');
    }, 'image/png');
});

downloadSvgButton.addEventListener('click', async () => {
    if (currentPayload === null) return;
    const svgString = await generateSVG(currentPayload, { foreground: fieldFg.value, background: fieldBg.value, errorCorrectionLevel: ecLevel });
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    triggerDownload(blob, 'qr-code.svg');
});

copyImageButton.addEventListener('click', async () => {
    if (currentPayload === null) return;
    try {
        const canvas = await generatePNGCanvas(currentPayload, { foreground: fieldFg.value, background: fieldBg.value, errorCorrectionLevel: ecLevel });
        const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
        if (!blob) throw new Error('Could not create image');
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        copyStatus.textContent = 'Copied to clipboard.';
    } catch {
        copyStatus.textContent = 'Copy failed. Try downloading instead.';
    }
});

render();
