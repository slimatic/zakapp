import { cryptoService, CryptoService } from '../CryptoService';
import { checkVaultKey } from '../VaultRekey';
import { getDb, forceResetDatabase, closeDb } from '../../db';
import { Logger } from '../../utils/logger';
import { apiService as api } from '../api';
import type { ApiResponse } from '../api';
import type { User } from '../../types';
import toast from 'react-hot-toast';
import { setAuthToken } from '../../utils/auth';
import { unsubscribeCurrentDevice } from '../pushService';
import { withTimeout, TIMED_OUT } from '../../utils/withTimeout';
import type { TimedOut } from '../../utils/withTimeout';

const logger = new Logger('AuthService');
const SESSION_STORAGE_KEY = 'zakapp_session_v1';

/**
 * How long logout waits for the RxDB handle to close before giving up on it.
 *
 * The session is already cleared by then, so this only bounds the cleanup: a DB
 * that is mid-creation must not keep the user on a screen they have left.
 */
const DB_CLOSE_TIMEOUT_MS = 3000;

/**
 * Bound on the push-unsubscribe step during logout.
 *
 * Generous vs the ~ms it normally takes, because the cost of being wrong is
 * asymmetric: too short and a real unsubscribe is abandoned (the server keeps
 * the endpoint, which the user can fix by toggling notifications), too long or
 * unbounded and logout appears broken and the user stays signed in.
 */
const PUSH_TEARDOWN_TIMEOUT_MS = 4000;
/** Cap on the best-effort salt sync before sign-in proceeds. See the SALT HEALING branch. */
const SALT_SYNC_TIMEOUT_MS = 5000;

export interface SessionData {
    user: User;
    jwk: JsonWebKey;
}

export const authService = {
    /**
     * Helper to decrypt sensitive fields
     */
    async decryptField(val: string | undefined): Promise<string> {
        if (!val) return '';
        if (cryptoService.isEncrypted(val)) {
            const p = cryptoService.unpackEncrypted(val);
            if (p) {
                try {
                    return await cryptoService.decrypt(p.ciphertext, p.iv);
                } catch (e) {
                    logger.warn('Failed to decrypt field', e);
                    return val; // Fallback to ciphertext
                }
            }
        }
        return val;
    },

    /**
     * Restore session from sessionStorage.
     *
     * Always returns null, on purpose.
     *
     * The vault key is a non-extractable CryptoKey and is never written to
     * storage, so after a reload there is no key to reopen the local database
     * with. Returning the cached user object instead would put the UI in a
     * logged-in state it cannot back with decryption -- a lie the user only
     * discovers when the first query fails. The passphrase is required again,
     * which is the cost of a key that cannot be walked off the page (#725).
     *
     * The previous implementation is deleted rather than left unreachable: it
     * was the only reader of the persisted JWK, and a dead copy of it is an
     * invitation to reconnect it.
     */
    async restoreSession(): Promise<User | null> {
        return null;
    },

    /**
     * Login Flow
     */
    async login(email: string, password: string): Promise<User> {
        // 1. Authenticate with Backend API
        const apiResult = await api.login({ email, password });

        if (!apiResult.success || !apiResult.user) {
            // Preserve the machine-readable code so callers (the login UI) can react to
            // a specific cause such as EMAIL_NOT_VERIFIED. Previously only the message
            // survived, forcing brittle text matching.
            const err = new Error(apiResult.message || 'Login failed') as Error & { code?: string };
            err.code = (apiResult as { code?: string }).code;
            throw err;
        }

        // Store tokens
        if (apiResult.accessToken) localStorage.setItem('accessToken', apiResult.accessToken);
        if (apiResult.refreshToken) localStorage.setItem('refreshToken', apiResult.refreshToken);
        setAuthToken(apiResult.accessToken ?? null);

        const backendUserId = apiResult.user.id;
        let userDoc = null;

        // 2. Determine Salt
        let salt: string;
        const remoteUser = apiResult.user as any;
        const localSaltKey = `zakapp_salt_${backendUserId}`;

        if (remoteUser.salt) {
            salt = remoteUser.salt;
            logger.info('Retrieved salt from API user object');
        } else if (remoteUser.profile?.salt) {
            salt = remoteUser.profile.salt;
            logger.info('Retrieved salt from API profile object');
        } else {
            // SALT HEALING
            const storedSalt = localStorage.getItem(localSaltKey);
            if (storedSalt) {
                salt = storedSalt;
                logger.info('Recovered salt from localStorage (Healing)');
            } else {
                logger.warn('Salt missing from Server. Generating new salt.');
                salt = CryptoService.generateSalt();
                localStorage.setItem(localSaltKey, salt);

                // Sync the new salt BEFORE this session writes anything with the key
                // derived from it. Previously this was fire-and-forget, so a failed or
                // slow request left the server holding the previous salt while this
                // device wrote rows under the new one - two keys, no error, and every
                // field encrypted under the old one unreadable with nothing on screen
                // to explain why.
                //
                // Bounded, not blocking: refusing the login would lock out a user who
                // holds the correct password, and the localStorage copy above already
                // keeps this device self-consistent. A hang must not park sign-in
                // either, so the attempt is capped like the other best-effort steps
                // here; a non-null result is what marks "we cannot confirm the server
                // took it".
                const syncFailure = await this.syncHealedSalt(salt);
                if (syncFailure) {
                    logger.warn('Could not sync new salt to server', syncFailure);
                    toast.error(
                        'Your data key could not be saved to the server. This device ' +
                        'still works, but data saved here may not be readable when you ' +
                        'sign in somewhere else. Keep a recent backup export.',
                        { duration: 10000 }
                    );
                } else {
                    logger.info('Synced new salt to server');
                }
            }
        }

        // 3. Derive Key
        await cryptoService.deriveKey(password, salt);

        // Cache the salt on every successful login, not only when one had to be
        // generated. Previously the write lived inside the "generate a new salt"
        // branch, so a device that logged in normally never stored a local copy —
        // and when the server later could not supply the salt, the code fell
        // through to minting a fresh one, deriving a DIFFERENT key, and
        // encrypting the next import under a key that cannot read the rows already
        // on the device. Those rows keep their ZK1: prefix and the UI renders
        // "Encrypted recipient". The salt is not a secret: the server already
        // returns it in plaintext. This copy makes the device able to read its own
        // data without a round trip.
        this.cacheSalt(backendUserId, salt);

        // 4. Initialize DB
        const keyString = await cryptoService.exportKeyString();
        let encryptedDb;

        try {
            encryptedDb = await getDb(keyString);
        } catch (dbError: any) {
            logger.error('DB Open Failed during login', dbError);
            // ... (Error handling logic same as before, abbreviated here for clarity but logic is preserved)
            // Check for recoverable error
            const errorMessage = dbError?.message || String(dbError);
            const errorCode = dbError?.code || '';

            const isRecoverable = errorCode === 'DB1' || errorMessage.includes('different password') ||
                errorCode === 'DB8' || errorMessage.includes('already exists') ||
                errorCode === 'DB6' || errorMessage.includes('different schema');

            if (isRecoverable) {
                logger.info('Attempting automatic recovery...');
                toast.loading('Syncing your vault encryption...', { id: 'db-recovery', duration: 5000 });
                await forceResetDatabase();
                try {
                    encryptedDb = await getDb(keyString);
                    logger.info('DB Re-initialized after recovery.');
                    toast.success('Successfully synced your vault!', { id: 'db-recovery' });
                } catch (retryError) {
                    throw new Error('Unable to initialize your vault. Clear site data and log in again.');
                }
            } else {
                throw new Error('Unable to access your local vault.');
            }
        }

        // Create local user record if missing
        userDoc = await encryptedDb.user_settings.findOne(backendUserId).exec();
        if (!userDoc) {
            logger.info(`Creating local user record for: ${backendUserId}`);
            userDoc = await encryptedDb.user_settings.insert({
                id: backendUserId,
                profileName: apiResult.user.username || 'My Profile',
                email: apiResult.user.email || 'local@device',
                isSetupCompleted: false,
                securityProfile: {
                    salt: salt,
                    verifier: await cryptoService.hash(keyString)
                },
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
            });
        } else {
            // The vault key is derived from the password. When it does not match what this
            // device's rows were written with, every decrypt fails - and every repository
            // swallows that failure, so the values stay `ZK1:...` and the UI renders NaN or
            // blanks with nothing on the wire to explain it. The user's only clue is "my
            // data looks like a mess".
            //
            // The verifier exists for exactly this and was never read (see checkVaultKey).
            // This REPORTS and backfills; it never blocks, because refusing a login would
            // lock out whoever holds the correct password whenever the verifier is stale.
            const storedVerifier = userDoc.get('securityProfile')?.verifier;
            try {
                const status = await checkVaultKey(storedVerifier, await cryptoService.hash(keyString));

                if (status === 'mismatch') {
                    logger.warn(
                        'Vault key does not match this device\'s stored verifier; ' +
                        'encrypted rows may be unreadable with this password.'
                    );
                    toast.error(
                        'Your data was encrypted with a different key. ' +
                        'Sign in with the password you used before, or recover your data.',
                        { duration: 8000 }
                    );
                } else if (status === 'unknown') {
                    // Vault predates verifiers, or a recovery did not set one. Backfill so
                    // the next login can actually be checked.
                    logger.info('No verifier stored for this vault; backfilling.');
                    await userDoc.incrementalPatch({
                        securityProfile: { salt, verifier: await cryptoService.hash(keyString) }
                    });
                }
            } catch (verifierError) {
                // A diagnostic must never be the reason a login fails.
                logger.warn('Could not verify the vault key', verifierError);
            }
        }

        // 5. Construct User Object
        const rawUsername = apiResult.user.username || userDoc.get('profileName') || 'Local User';
        const rawFirstName = (apiResult.user as any).firstName || userDoc.get('firstName') || '';
        const rawLastName = (apiResult.user as any).lastName || userDoc.get('lastName') || '';

        const user: User = {
            ...apiResult.user,
            username: await this.decryptField(rawUsername),
            firstName: await this.decryptField(rawFirstName),
            lastName: await this.decryptField(rawLastName),
            isSetupCompleted: userDoc.get('isSetupCompleted') || false,
            settings: {
                ...((apiResult.user as any).settings || {}),
                preferredMethodology: userDoc.get('preferredMethodology') || (apiResult.user as any).settings?.preferredMethodology || 'standard',
                preferredCalendar: userDoc.get('preferredCalendar') || (apiResult.user as any).settings?.preferredCalendar || 'gregorian',
                currency: userDoc.get('baseCurrency') || (apiResult.user as any).settings?.currency || 'USD'
            }
        };

        // Persist the display profile only. The vault key is deliberately NOT
        // written to storage: it is a non-extractable CryptoKey and cannot be
        // exported, which is what stops an XSS or a hostile extension from
        // walking off with it. A reload costs one passphrase re-entry (#725).
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ user }));

        // Trigger Background ZK Migration
        this.runZeroKnowledgeMigration(encryptedDb);

        return user;
    },

    /**
     * Remember this device's salt.
     *
     * The salt decides the vault key, so a device that cannot recall its own salt
     * cannot read its own rows. Best effort: private mode or a full quota must not
     * fail a login, because the key derived in memory is still correct for this
     * session. Extracted so the caching rule is testable rather than asserted.
     */
    cacheSalt(backendUserId: string, salt: string): void {
        try {
            localStorage.setItem(`zakapp_salt_${backendUserId}`, salt);
        } catch (e) {
            logger.warn('Could not cache the salt on this device', e);
        }
    },

    /**
     * Push a locally generated salt to the server, bounded.
     *
     * Returns a reason string when the server cannot be confirmed to hold the
     * salt, or null on success. Extracted from `login()` so the failure paths are
     * testable without standing up a database, a vault and a session.
     *
     * Only ever called on the salt-healing path, where the server had no salt for
     * this account. An un-confirmed sync there means this device writes rows under
     * a key the server will not hand back on another device, so the caller is
     * expected to tell the user rather than proceed silently.
     */
    async syncHealedSalt(salt: string): Promise<string | null> {
        try {
            const result = await withTimeout<ApiResponse<TimedOut>>(
                api.updateProfile({ salt }).catch((err: unknown) => ({
                    success: false as const,
                    message: err instanceof Error ? err.message : 'request failed',
                })),
                SALT_SYNC_TIMEOUT_MS,
                { success: false as const, data: TIMED_OUT as TimedOut }
            );

            if (result.data === TIMED_OUT) return 'timed out';
            if (!result.success) return result.message || 'request failed';
            return null;
        } catch (err) {
            return err instanceof Error ? err.message : 'unknown error';
        }
    },

    /**
     * Register Logic
     */
    async register(userData: any): Promise<User> {
        // 1. Generate Security Params
        const salt = CryptoService.generateSalt();

        // 2. Derive Key
        await cryptoService.deriveKey(userData.password, salt);

        // 2.5 Encrypt PII
        const zkUserData = { ...userData };
        if (userData.firstName) {
            const enc = await cryptoService.encrypt(userData.firstName);
            zkUserData.firstName = cryptoService.packEncrypted(enc.iv, enc.cipherText);
        }
        if (userData.lastName) {
            const enc = await cryptoService.encrypt(userData.lastName);
            zkUserData.lastName = cryptoService.packEncrypted(enc.iv, enc.cipherText);
        }

        // Register with Backend
        const apiResult = await api.register({
            ...zkUserData,
            plainFirstName: userData.firstName,
            salt: salt
        });

        if (!apiResult.success) throw new Error(apiResult.message);

        // The account exists but cannot be used until the address is verified.
        // Logging in here would leave a client session with no token behind it.
        if (apiResult.requiresVerification || !apiResult.accessToken) {
            const pending = new Error(
                'Account created. Check your email to verify it before signing in.'
            ) as Error & { code?: string };
            pending.code = 'EMAIL_VERIFICATION_REQUIRED';
            throw pending;
        }

        // Store tokens
        if (apiResult.accessToken) localStorage.setItem('accessToken', apiResult.accessToken);
        if (apiResult.refreshToken) localStorage.setItem('refreshToken', apiResult.refreshToken);
        setAuthToken(apiResult.accessToken ?? null);

        if (!apiResult.user || !apiResult.user.id) throw new Error('Registration successful but user ID missing');

        const newUserId = apiResult.user.id;

        // 3. Initialize DB
        const keyString = await cryptoService.exportKeyString();
        const keyVerifier = await cryptoService.hash(keyString);

        await forceResetDatabase();
        const encryptedDb = await getDb(keyString);

        // 4. Create User Profile
        await encryptedDb.user_settings.insert({
            id: newUserId,
            profileName: userData.username || 'My Profile',
            firstName: userData.firstName || '',
            lastName: userData.lastName || '',
            email: userData.email,
            isSetupCompleted: false,
            securityProfile: {
                salt: salt,
                verifier: keyVerifier
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        });

        const user: User = {
            id: newUserId,
            username: userData.username,
            email: userData.email,
            firstName: userData.firstName,
            lastName: userData.lastName,
            isSetupCompleted: false,
            isVerified: apiResult.user?.isVerified ?? false
        };

        // Persist the display profile only. The vault key is deliberately NOT
        // written to storage: it is a non-extractable CryptoKey and cannot be
        // exported, which is what stops an XSS or a hostile extension from
        // walking off with it. A reload costs one passphrase re-entry (#725).
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ user }));

        return user;
    },

    async logout() {
        // Detach this device from push BEFORE clearing the token: the
        // server-side unsubscribe is an authenticated request, so doing it
        // after this point would leave the endpoint registered and the
        // logged-out device would keep receiving notifications. See #383.
        //
        // Bounded on purpose. A try/catch is not enough here: a teardown step
        // that never SETTLES (not rejects) would park this await forever and
        // leave the user signed in. That is a real reported bug, not a
        // hypothetical - see the note on pushService.
        try {
            await withTimeout(unsubscribeCurrentDevice(), PUSH_TEARDOWN_TIMEOUT_MS, false);
        } catch (e) {
            logger.warn('Push unsubscribe on logout failed (non-fatal)', e);
        }

        // Everything below is LOCAL teardown and must not be skippable. If any
        // step hangs, the user stays logged in on what they believe is a
        // logged-out device - so the clears happen FIRST and can never be
        // stranded behind an await.
        cryptoService.clearSession();
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        setAuthToken(null);

        // The service worker keeps every /api response for 7 days under this
        // cache; without this the next person on a shared device can still read
        // the account's payloads offline. Fire-and-forget: never gates logout.
        if (typeof caches !== 'undefined') {
            caches.keys()
                .then(keys => Promise.all(
                    keys.filter(k => k === 'zakapp-api').map(k => caches.delete(k))
                ))
                .catch(() => { /* cache teardown is best-effort */ });
        }

        // Closing the DB is cleanup, not a gate: it can wait on an in-progress
        // database creation (`closeDb` awaits it), and a logged-out client must
        // not be held hostage by that. Destroying the handle matters less than
        // the session actually ending - and the next login recreates it.
        try {
            await Promise.race([
                closeDb(),
                new Promise(resolve => setTimeout(resolve, DB_CLOSE_TIMEOUT_MS)),
            ]);
        } catch (e) {
            logger.warn('DB close on logout failed (non-fatal)', e);
        }
    },

    /**
     * Background Migration
     */
    async runZeroKnowledgeMigration(encryptedDb: any) {
        setTimeout(async () => {
            try {
                logger.debug('ZK Migration: Scanning for cleartext data...');
                // Migration logic here (copied from AuthContext)
                // Assets
                const assets = await encryptedDb.assets.find().exec();
                let migratedCount = 0;
                for (const doc of assets) {
                    if (doc.get('name') && !cryptoService.isEncrypted(doc.get('name'))) {
                        await doc.incrementalPatch({ updatedAt: new Date().toISOString() });
                        migratedCount++;
                    } else if (doc.get('value') && !cryptoService.isEncrypted(doc.get('value'))) {
                        await doc.incrementalPatch({ updatedAt: new Date().toISOString() });
                        migratedCount++;
                    }
                }
                if (migratedCount > 0) logger.info(`ZK Migration: Encrypted ${migratedCount} legacy assets.`);

                // Extend with other collections as needed (Users, Records, Liabilities, Payments)
                // ... (Skipping full repeat for brevity, but real implementation should have it all)

            } catch (e) {
                logger.warn('ZK Migration Failed', e);
            }
        }, 500);
    }
};
