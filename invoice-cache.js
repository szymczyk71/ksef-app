const Database = require('better-sqlite3');

const SCHEMA_VERSION = 2;

function toUtcIso(value) {
    if (!value) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return d.toISOString();
}

function normalizeMoney(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}

class InvoiceCache {
    constructor(dbPath) {
        this.db = new Database(dbPath);
        this.db.pragma('journal_mode = WAL');
        this.db.pragma('foreign_keys = ON');
        this.init();
    }

    init() {
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS meta (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
        `);

        const currentVersionRow = this.db
            .prepare(`SELECT value FROM meta WHERE key = 'schema_version'`)
            .get();

        const currentVersion = Number(currentVersionRow?.value || 0);

        if (currentVersion !== SCHEMA_VERSION) {
            this.rebuildSchema();
        } else {
            this.createTables();
        }

        this.prepareStatements();
    }

    rebuildSchema() {
        this.db.exec(`
            DROP TABLE IF EXISTS invoice_cache;
            DROP TABLE IF EXISTS sync_state;
            DROP TABLE IF EXISTS cache_windows;
        `);

        this.createTables();

        this.db.prepare(`
            INSERT INTO meta (key, value)
            VALUES ('schema_version', ?)
            ON CONFLICT(key) DO UPDATE SET value = excluded.value
        `).run(String(SCHEMA_VERSION));
    }

    createTables() {
        this.db.exec(`
            CREATE TABLE IF NOT EXISTS invoice_cache (
                account_nip TEXT NOT NULL,
                subject_type TEXT NOT NULL,
                ksef_number TEXT NOT NULL,
                invoice_number TEXT,
                issue_date TEXT,
                invoicing_date TEXT,
                permanent_storage_date TEXT,
                seller_name TEXT,
                seller_nip TEXT,
                net_amount REAL NOT NULL DEFAULT 0,
                gross_amount REAL NOT NULL DEFAULT 0,
                invoice_type TEXT,
                has_third_party INTEGER NOT NULL DEFAULT 0,
                updated_at TEXT NOT NULL,
                PRIMARY KEY (account_nip, subject_type, ksef_number)
            );

            CREATE INDEX IF NOT EXISTS idx_invoice_cache_invoicing_date
            ON invoice_cache(account_nip, subject_type, invoicing_date DESC);

            CREATE INDEX IF NOT EXISTS idx_invoice_cache_issue_date
            ON invoice_cache(account_nip, subject_type, issue_date DESC);

            CREATE INDEX IF NOT EXISTS idx_invoice_cache_invoice_number
            ON invoice_cache(account_nip, subject_type, invoice_number);

            CREATE INDEX IF NOT EXISTS idx_invoice_cache_seller_name
            ON invoice_cache(account_nip, subject_type, seller_name);

            CREATE INDEX IF NOT EXISTS idx_invoice_cache_seller_nip
            ON invoice_cache(account_nip, subject_type, seller_nip);

            CREATE INDEX IF NOT EXISTS idx_invoice_cache_ksef
            ON invoice_cache(account_nip, subject_type, ksef_number);

            CREATE TABLE IF NOT EXISTS sync_state (
                account_nip TEXT NOT NULL,
                subject_type TEXT NOT NULL,
                last_permanent_storage_date TEXT,
                last_hwm_date TEXT,
                synced_at TEXT NOT NULL,
                PRIMARY KEY (account_nip, subject_type)
            );

            CREATE TABLE IF NOT EXISTS cache_windows (
                account_nip TEXT NOT NULL,
                subject_type TEXT NOT NULL,
                date_type TEXT NOT NULL,
                from_iso TEXT NOT NULL,
                to_iso TEXT NOT NULL,
                complete INTEGER NOT NULL DEFAULT 1,
                synced_at TEXT NOT NULL
            );

            CREATE INDEX IF NOT EXISTS idx_cache_windows_lookup
            ON cache_windows(account_nip, subject_type, date_type, from_iso, to_iso, complete);
        `);
    }

    prepareStatements() {
        this.upsertInvoiceStmt = this.db.prepare(`
            INSERT INTO invoice_cache (
                account_nip,
                subject_type,
                ksef_number,
                invoice_number,
                issue_date,
                invoicing_date,
                permanent_storage_date,
                seller_name,
                seller_nip,
                net_amount,
                gross_amount,
                invoice_type,
                has_third_party,
                updated_at
            ) VALUES (
                @account_nip,
                @subject_type,
                @ksef_number,
                @invoice_number,
                @issue_date,
                @invoicing_date,
                @permanent_storage_date,
                @seller_name,
                @seller_nip,
                @net_amount,
                @gross_amount,
                @invoice_type,
                @has_third_party,
                @updated_at
            )
            ON CONFLICT(account_nip, subject_type, ksef_number) DO UPDATE SET
                invoice_number = excluded.invoice_number,
                issue_date = excluded.issue_date,
                invoicing_date = excluded.invoicing_date,
                permanent_storage_date = excluded.permanent_storage_date,
                seller_name = excluded.seller_name,
                seller_nip = excluded.seller_nip,
                net_amount = excluded.net_amount,
                gross_amount = excluded.gross_amount,
                invoice_type = excluded.invoice_type,
                has_third_party = excluded.has_third_party,
                updated_at = excluded.updated_at
        `);

        this.upsertSyncStateStmt = this.db.prepare(`
            INSERT INTO sync_state (
                account_nip,
                subject_type,
                last_permanent_storage_date,
                last_hwm_date,
                synced_at
            ) VALUES (
                @account_nip,
                @subject_type,
                @last_permanent_storage_date,
                @last_hwm_date,
                @synced_at
            )
            ON CONFLICT(account_nip, subject_type) DO UPDATE SET
                last_permanent_storage_date = excluded.last_permanent_storage_date,
                last_hwm_date = excluded.last_hwm_date,
                synced_at = excluded.synced_at
        `);

        this.getSyncStateStmt = this.db.prepare(`
            SELECT *
            FROM sync_state
            WHERE account_nip = ? AND subject_type = ?
        `);

        this.insertWindowStmt = this.db.prepare(`
            INSERT INTO cache_windows (
                account_nip,
                subject_type,
                date_type,
                from_iso,
                to_iso,
                complete,
                synced_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `);

        this.isRangeCoveredStmt = this.db.prepare(`
            SELECT 1
            FROM cache_windows
            WHERE account_nip = ?
              AND subject_type = ?
              AND date_type = ?
              AND complete = 1
              AND from_iso <= ?
              AND to_iso >= ?
            LIMIT 1
        `);

        this.countInvoicesStmt = this.db.prepare(`
            SELECT COUNT(*) AS count FROM invoice_cache
        `);

        this.countWindowsStmt = this.db.prepare(`
            SELECT COUNT(*) AS count FROM cache_windows
        `);

        this.deleteAllInvoicesStmt = this.db.prepare(`DELETE FROM invoice_cache`);
        this.deleteAllWindowsStmt = this.db.prepare(`DELETE FROM cache_windows`);
        this.deleteAllSyncStmt = this.db.prepare(`DELETE FROM sync_state`);

        this.deleteOldInvoicesStmt = this.db.prepare(`
            DELETE FROM invoice_cache
            WHERE
                (invoicing_date IS NOT NULL AND invoicing_date < ?)
                OR
                (invoicing_date IS NULL AND updated_at < ?)
        `);

        this.deleteOldWindowsStmt = this.db.prepare(`
            DELETE FROM cache_windows
            WHERE to_iso < ?
        `);

        this.upsertTx = this.db.transaction((rows) => {
            for (const row of rows) {
                this.upsertInvoiceStmt.run(row);
            }
        });

        this.clearAllTx = this.db.transaction(() => {
            this.deleteAllInvoicesStmt.run();
            this.deleteAllWindowsStmt.run();
            this.deleteAllSyncStmt.run();
        });

        this.purgeTx = this.db.transaction((cutoffIso) => {
            const deletedInvoices = this.deleteOldInvoicesStmt.run(cutoffIso, cutoffIso).changes;
            const deletedWindows = this.deleteOldWindowsStmt.run(cutoffIso).changes;

            return {
                deletedInvoices,
                deletedWindows
            };
        });
    }

    normalizeMetadata(accountNip, subjectType, item) {
        const now = new Date().toISOString();

        return {
            account_nip: accountNip,
            subject_type: subjectType,
            ksef_number: item.ksefNumber || '',
            invoice_number: item.invoiceNumber || null,
            issue_date: item.issueDate || null,
            invoicing_date: toUtcIso(item.invoicingDate),
            permanent_storage_date: toUtcIso(item.permanentStorageDate),
            seller_name: item.seller?.name || item.subjectBy?.name || null,
            seller_nip: item.seller?.nip || item.subjectBy?.nip || null,
            net_amount: normalizeMoney(item.netAmount),
            gross_amount: normalizeMoney(item.grossAmount),
            invoice_type: item.invoiceType || null,
            has_third_party: Array.isArray(item.thirdSubjects) && item.thirdSubjects.length > 0 ? 1 : 0,
            updated_at: now
        };
    }

    upsertInvoices(accountNip, subjectType, invoices) {
        if (!Array.isArray(invoices) || invoices.length === 0) return 0;

        const rows = invoices
            .filter(inv => inv && inv.ksefNumber)
            .map(inv => this.normalizeMetadata(accountNip, subjectType, inv));

        this.upsertTx(rows);
        return rows.length;
    }

    getSyncState(accountNip, subjectType) {
        return this.getSyncStateStmt.get(accountNip, subjectType) || null;
    }

    setSyncState(accountNip, subjectType, lastPermanentStorageDate, lastHwmDate) {
        this.upsertSyncStateStmt.run({
            account_nip: accountNip,
            subject_type: subjectType,
            last_permanent_storage_date: lastPermanentStorageDate || null,
            last_hwm_date: lastHwmDate || null,
            synced_at: new Date().toISOString()
        });
    }

    markRangeCovered(accountNip, subjectType, dateType, fromIso, toIso) {
        this.insertWindowStmt.run(
            accountNip,
            subjectType,
            dateType,
            fromIso,
            toIso,
            1,
            new Date().toISOString()
        );
    }

    isRangeCovered(accountNip, subjectType, dateType, fromIso, toIso) {
        return !!this.isRangeCoveredStmt.get(
            accountNip,
            subjectType,
            dateType,
            fromIso,
            toIso
        );
    }

    searchInvoices({
                       accountNip,
                       subjectType,
                       dateFromIso,
                       dateToIso,
                       contractorName,
                       contractorNip,
                       ksefNumber,
                       invoiceNumber,
                       amountFrom,
                       amountTo,
                       invoiceType,
                       onlyThirdParty
                   }) {
        const where = [
            'account_nip = @accountNip',
            'subject_type = @subjectType'
        ];

        const params = {
            accountNip,
            subjectType
        };

        if (dateFromIso) {
            where.push('invoicing_date >= @dateFromIso');
            params.dateFromIso = dateFromIso;
        }

        if (dateToIso) {
            where.push('invoicing_date <= @dateToIso');
            params.dateToIso = dateToIso;
        }

        if (ksefNumber) {
            where.push('ksef_number LIKE @ksefLike');
            params.ksefLike = `%${ksefNumber.trim()}%`;
        }

        if (invoiceNumber) {
            where.push('invoice_number LIKE @invoiceNumberLike');
            params.invoiceNumberLike = `%${invoiceNumber.trim()}%`;
        }

        if (contractorName) {
            where.push('LOWER(COALESCE(seller_name, \'\')) LIKE @contractorNameLike');
            params.contractorNameLike = `%${contractorName.trim().toLowerCase()}%`;
        }

        if (contractorNip) {
            where.push('COALESCE(seller_nip, \'\') LIKE @contractorNipLike');
            params.contractorNipLike = `%${String(contractorNip).replace(/\D/g, '')}%`;
        }

        if (Number.isFinite(amountFrom)) {
            where.push('gross_amount >= @amountFrom');
            params.amountFrom = Number(amountFrom);
        }

        if (Number.isFinite(amountTo)) {
            where.push('gross_amount <= @amountTo');
            params.amountTo = Number(amountTo);
        }

        if (invoiceType && invoiceType !== 'all') {
            where.push('UPPER(COALESCE(invoice_type, \'\')) = UPPER(@invoiceType)');
            params.invoiceType = invoiceType;
        }

        if (onlyThirdParty) {
            where.push('has_third_party = 1');
        }

        const sql = `
            SELECT
                ksef_number,
                invoice_number,
                issue_date,
                invoicing_date,
                net_amount,
                gross_amount,
                seller_name,
                seller_nip,
                invoice_type,
                has_third_party
            FROM invoice_cache
            WHERE ${where.join(' AND ')}
            ORDER BY invoicing_date DESC, ksef_number DESC
            LIMIT 5000
        `;

        const rows = this.db.prepare(sql).all(params);

        return rows.map(row => ({
            ksefReferenceNumber: row.ksef_number || '-',
            issueDate: row.issue_date || '-',
            invoicingDate: row.invoicing_date || '-',
            net: normalizeMoney(row.net_amount),
            gross: normalizeMoney(row.gross_amount),
            sellerName: row.seller_name || 'Nieznany',
            sellerNip: row.seller_nip || '---',
            invoiceNumber: row.invoice_number || '-',
            type: row.invoice_type || 'VAT',
            hasThirdParty: !!row.has_third_party
        }));
    }

    purgeOlderThan(days = 180) {
        const cutoffIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
        return this.purgeTx(cutoffIso);
    }

    clearAll() {
        const invoiceCount = this.countInvoicesStmt.get().count;
        const windowCount = this.countWindowsStmt.get().count;

        this.clearAllTx();

        return {
            deletedInvoices: invoiceCount,
            deletedWindows: windowCount
        };
    }
}

module.exports = {
    InvoiceCache
};