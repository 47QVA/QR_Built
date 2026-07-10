export type WifiEncryption = 'WPA' | 'WEP' | 'nopass';

export interface WifiFields {
    ssid: string;
    password: string;
    encryption: WifiEncryption;
}

export interface VCardFields {
    name: string;
    phone: string;
    email: string;
    org: string;
}

/** Escapes characters reserved by the WIFI:/MECARD: mini-format spec: backslash, semicolon, comma, colon. */
function escapeField(value: string): string {
    return value.replace(/([\\;,:])/g, '\\$1');
}

export function buildWifiPayload({ ssid, password, encryption }: WifiFields): string {
    const type = encryption === 'nopass' ? 'nopass' : encryption;
    const escapedSsid = escapeField(ssid);
    const passwordSegment = type === 'nopass' ? '' : `P:${escapeField(password)};`;
    return `WIFI:T:${type};S:${escapedSsid};${passwordSegment};`;
}

export function buildMecardPayload({ name, phone, email, org }: VCardFields): string {
    const segments: string[] = [];
    if (name.trim()) segments.push(`N:${escapeField(name)};`);
    if (phone.trim()) segments.push(`TEL:${escapeField(phone)};`);
    if (email.trim()) segments.push(`EMAIL:${escapeField(email)};`);
    if (org.trim()) segments.push(`ORG:${escapeField(org)};`);
    return `MECARD:${segments.join('')};`;
}
