/**
 * Copyright (c) 2024 ZakApp Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 */

import axios from 'axios';
import * as crypto from 'crypto';
import { Logger } from '../utils/logger';

const logger = new Logger('SyncService');


export class SyncService {
    private couchDbUrl: string;
    private couchUser: string;
    private couchPass: string;
    private jwtSecret: string;
    private _initialized: boolean = false;

    constructor() {
        this.couchDbUrl = process.env.COUCHDB_URL || 'http://couchdb:5984';
        this.couchUser = process.env.COUCHDB_USER || '';
        this.couchPass = process.env.COUCHDB_PASSWORD || '';
        this.jwtSecret = process.env.COUCHDB_JWT_SECRET || '';
    }

    /**
     * Basic auth header for admin operations. Built on use, so a deployment that
     * forgot COUCHDB_PASSWORD fails with an error instead of reaching CouchDB with
     * a default credential.
     */
    private get authHeader(): string {
        if (!this.couchUser || !this.couchPass) {
            throw new Error('COUCHDB_USER and COUCHDB_PASSWORD must be set');
        }
        return 'Basic ' + Buffer.from(`${this.couchUser}:${this.couchPass}`).toString('base64');
    }

    /**
     * Generates a deterministic CouchDB password for a user
     */
    private generateCouchDBPassword(userId: string): string {
        if (!this.jwtSecret) throw new Error('COUCHDB_JWT_SECRET missing');
        return crypto
            .createHmac('sha256', this.jwtSecret)
            .update(userId)
            .digest('hex');
    }

    /**
     * Get safe user ID for CouchDB naming
     */
    private getSafeUserId(userId: string): string {
        // Validate userId to prevent path traversal/injection in CouchDB URLs
        // Only allow alphanumeric, hyphen, underscore (typical UUID/slug format)
        if (!/^[a-zA-Z0-9_-]+$/.test(userId)) {
            throw new Error(`Invalid userId format: ${userId}`);
        }
        return userId.toLowerCase().replace(/[^a-z0-9]/g, '_');
    }

    /**
     * Get list of database names for a user.
     *
     * Must list every collection the client replicates. The two lists are separate
     * because this project resolves `@zakapp/shared` to a local type shim
     * (server/src/shared_local.ts) rather than to the package, so a constant cannot
     * be shared between them.
     *
     * When they disagree the failure is quiet: the client opens a replication to a
     * database that was never created, CouchDB answers 404, and RxDB reports it as
     * an `RC_PULL` sync error. Nothing fails to start, so the only symptom is a
     * console line and a collection that silently never syncs. That is what happened
     * when `asset_amount_events` was added to the client and not here.
     * `client/src/services/__tests__/syncCollectionsParity.test.ts` fails if the two
     * lists diverge again.
     */
    private getUserDatabaseNames(safeUserId: string): string[] {
        return [
            `zakapp_${safeUserId}_assets`,
            `zakapp_${safeUserId}_asset_amount_events`,
            `zakapp_${safeUserId}_liabilities`,
            `zakapp_${safeUserId}_nisab_year_records`,
            `zakapp_${safeUserId}_payment_records`,
            `zakapp_${safeUserId}_user_settings`
        ];
    }

    /**
     * Check if service is fully configured
     */
    public isConfigured(): boolean {
        return !!this.jwtSecret;
    }

    /**
     * Ensure user exists in CouchDB and has access to their databases
     */
    public async ensureUserAndDatabases(userId: string) {
        if (!this.isConfigured()) {
            throw new Error('Sync service not configured (missing COUCHDB_JWT_SECRET)');
        }

        await this.ensureCouchDbInitialized();

        const safeUserId = this.getSafeUserId(userId);
        const couchUsername = `user_${safeUserId}`;
        const couchPassword = this.generateCouchDBPassword(userId);

        logger.info(`Ensuring CouchDB user: ${couchUsername}`);


        // 1. Ensure CouchDB User exists in _users
        // Use retry logic to handle race conditions when multiple requests hit simultaneously
        const MAX_RETRIES = 3;
        for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
            try {
                const userDocUrl = `${this.couchDbUrl}/_users/org.couchdb.user:${couchUsername}`;
                let rev: string | undefined = undefined;

                try {
                    // Check if user exists and get revision
                    const existingUser = await axios.get(userDocUrl, { headers: { 'Authorization': this.authHeader } });
                    rev = existingUser.data._rev;
                    logger.info(`CouchDB user exists: ${couchUsername} (rev: ${rev})`);

                } catch (userErr: any) {
                    if (userErr.response?.status !== 404) {
                        throw userErr;
                    }
                }

                // Create or Update user
                await axios.put(userDocUrl, {
                    _id: `org.couchdb.user:${couchUsername}`,
                    name: couchUsername,
                    password: couchPassword,
                    roles: [couchUsername], // Role matches username for isolation
                    type: 'user',
                    ...(rev ? { _rev: rev } : {})
                }, { headers: { 'Authorization': this.authHeader, 'Content-Type': 'application/json' } });

                logger.info(`Ensure CouchDB user: ${couchUsername} (Synced Credentials)`);

                break; // Success, exit retry loop

            } catch (err: any) {
                // Handle 409 Conflict (race condition with another request)
                if (err.response?.status === 409 && attempt < MAX_RETRIES) {
                    // Small delay before retry to let the other request complete
                    await new Promise(r => setTimeout(r, 100 * attempt));
                    continue; // Retry with fresh rev fetch
                }
                logger.error('Failed to ensure CouchDB user:', err.response?.data || err.message);

                throw new Error(`Failed to ensure CouchDB user: ${err.message}`);
            }
        }

        // 2. Ensure user's databases exist and have correct permissions
        const dbNames = this.getUserDatabaseNames(safeUserId);

        for (const dbName of dbNames) {
            try {
                const checkUrl = `${this.couchDbUrl}/${dbName}`;

                // Check if database exists
                try {
                    await axios.head(checkUrl, {
                        headers: { 'Authorization': this.authHeader }
                    });
                } catch (checkErr: any) {
                    if (checkErr.response?.status === 404) {
                        // Database doesn't exist, create it
                        logger.info(`Creating database: ${dbName}`);


                        await axios.put(checkUrl, {}, {
                            headers: { 'Authorization': this.authHeader }
                        });
                        logger.info(`Created database: ${dbName}`);
                    } else {
                        throw checkErr;
                    }
                }

                // Always assert per-user security, not only when the database is
                // created. A database from an older build, or one whose first
                // _security write failed, otherwise keeps CouchDB's default
                // security object — and every account gets its own CouchDB
                // credentials from /api/sync/token.
                await axios.put(`${checkUrl}/_security`, {
                    admins: { names: [], roles: [] },
                    members: {
                        names: [couchUsername],
                        roles: [couchUsername]
                    }
                }, {
                    headers: {
                        'Authorization': this.authHeader,
                        'Content-Type': 'application/json'
                    }
                });
            } catch (err) {
                // Surface it: sync without per-user security is a cross-account
                // read, so a failure must not look like a successful provision.
                const detail = err as { response?: { data?: unknown }; message?: string };
                logger.error(`Error ensuring database ${dbName}:`, detail.response?.data || detail.message);
                throw new Error(`Failed to secure CouchDB database ${dbName}`);
            }
        }

        return {
            username: couchUsername,
            password: couchPassword,
            databases: dbNames
        };
    }

    private async ensureCouchDbInitialized(): Promise<void> {
        if (this._initialized) {
            return;
        }

        const systemDatabases = ['_users', '_replicator', '_global_changes'];

        for (const dbName of systemDatabases) {
            try {
                await axios.put(`${this.couchDbUrl}/${dbName}`, {}, {
                    headers: { 'Authorization': this.authHeader }
                });
                logger.info(`System database created: ${dbName}`);
            } catch (err: any) {
                if (err.response?.status === 412) {
                    logger.info(`System database already exists: ${dbName}`);
                } else {
                    logger.error(`Failed to ensure system database ${dbName}:`, err.response?.data || err.message);
                    throw new Error(`CouchDB initialization failed: ${err.message}`);
                }
            }
        }

        this._initialized = true;
        logger.info('CouchDB system databases initialized');
    }

    /**
     * Delete a user and all their databases from CouchDB
     * Used during account deletion to ensure data privacy
     */
    public async deleteUser(userId: string): Promise<void> {
        if (!this.isConfigured()) {
            logger.warn('Sync service not configured, skipping CouchDB deletion');

            return;
        }

        const safeUserId = this.getSafeUserId(userId);
        const couchUsername = `user_${safeUserId}`;

        logger.info(`Deleting CouchDB user and data for: ${couchUsername}`);


        // 1. Delete all user databases
        const dbNames = this.getUserDatabaseNames(safeUserId);
        for (const dbName of dbNames) {
            try {
                await axios.delete(`${this.couchDbUrl}/${dbName}`, {
                    headers: { 'Authorization': this.authHeader }
                });
            } catch (err: any) {
                if (err.response?.status === 404) {
                    logger.info(`Database already gone: ${dbName}`);

                } else {
                    logger.error(`Failed to delete database ${dbName}:`, err.message);

                    // Continue to try deleting other DBs even if one fails
                }
            }
        }

        // 2. Delete the user document
        try {
            const userDocUrl = `${this.couchDbUrl}/_users/org.couchdb.user:${couchUsername}`;
            const existingUser = await axios.get(userDocUrl, { headers: { 'Authorization': this.authHeader } });
            const rev = existingUser.data._rev;

            await axios.delete(`${userDocUrl}?rev=${rev}`, {
                headers: { 'Authorization': this.authHeader }
            });
        } catch (err: any) {
            if (err.response?.status === 404) {
                logger.info(`CouchDB user already gone: ${couchUsername}`);

            } else {
                logger.error(`Failed to delete CouchDB user ${couchUsername}:`, err.message);

            }
        }
    }
}

export const syncService = new SyncService();
