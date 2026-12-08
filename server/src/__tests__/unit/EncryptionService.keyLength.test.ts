import { describe, it, expect } from 'vitest';
import { EncryptionService } from '../../services/EncryptionService';

// 32 ASCII bytes.
const KEY32 = 'test-encryption-key-32-chars-!!!';
// 64 hex chars — the documented production form.
const KEY64HEX = 'a'.repeat(64);

describe('EncryptionService key handling', () => {
    it('round-trips with a 32-byte key', async () => {
        const ct = await EncryptionService.encrypt('hello', KEY32);
        await expect(EncryptionService.decrypt(ct, KEY32)).resolves.toBe('hello');
    });

    it('round-trips with a 64-character hex key', async () => {
        const ct = await EncryptionService.encrypt('hello', KEY64HEX);
        await expect(EncryptionService.decrypt(ct, KEY64HEX)).resolves.toBe('hello');
    });

    it('rejects a short key instead of zero-padding it', async () => {
        await expect(EncryptionService.encrypt('hello', 'tooshort')).rejects.toThrow(
            /ENCRYPTION_KEY|Invalid encryption key/
        );
    });

    it('rejects an over-long key instead of truncating it', async () => {
        await expect(EncryptionService.encrypt('hello', 'x'.repeat(40))).rejects.toThrow(
            /ENCRYPTION_KEY|Invalid encryption key/
        );
    });
});
