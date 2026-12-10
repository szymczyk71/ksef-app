const { setTimeout: sleep } = require('node:timers/promises');
const { ksefErrorCode } = require('./ksef-client');

const DAY_MS = 86400000;
const MAX_RANGE_MS = 100 * DAY_MS;
const PAGE_SIZE = 250;
const SYNC_TTL_MS = 15 * 60 * 1000;
const warsawOffset = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Warsaw', timeZoneName: 'shortOffset' });

function dayStartIso(day) {
    const utc = /^\d{4}-\d{2}-\d{2}$/.test(day) ? Date.parse(`${day}T00:00:00Z`) : NaN;
    if (!Number.isFinite(utc) || new Date(utc).toISOString().slice(0, 10) !== day) {
        throw new Error('Podaj poprawny zakres dat.');
    }
    // At 00:00 UTC Warsaw still has the offset that applied at local midnight.
    const zone = warsawOffset.formatToParts(utc).find(part => part.type === 'timeZoneName').value;
    const hours = Number(zone.replace('GMT', ''));
    return new Date(utc - hours * 3600000).toISOString();
}

function invoicingRange(dateFrom, dateTo) {
    const from = dayStartIso(dateFrom);
    if (dayStartIso(dateTo) < from) throw new Error('Data końcowa jest wcześniejsza od początkowej.');
    const nextDay = new Date(Date.parse(dateTo) + DAY_MS).toISOString().slice(0, 10);
    return { from, to: dayStartIso(nextDay) };
}

function compareTimestamps(a, b) {
    const milliseconds = Date.parse(a) - Date.parse(b);
    if (milliseconds !== 0) return milliseconds;
    const subMillisecond = value => (value.match(/\.\d{3}(\d+)/)?.[1] || '').padEnd(6, '0');
    return subMillisecond(a).localeCompare(subMillisecond(b));
}

function* windows(from, to) {
    while (compareTimestamps(from, to) < 0) {
        const limit = new Date(Date.parse(from) + MAX_RANGE_MS).toISOString();
        const end = compareTimestamps(limit, to) < 0 ? limit : to;
        yield { from, to: end };
        from = end;
    }
}

async function fetchWindow({ client, cache, account, subjectType, dateType, range, assertCurrent, reportDelay, pause }) {
    const permanent = dateType === 'PermanentStorage';
    const dateField = permanent ? 'permanentStorageDate' : 'invoicingDate';
    let from = range.from;
    let to = range.to;
    let pageOffset = 0;
    let hwm;

    while (true) {
        assertCurrent();
        let response;
        try {
            response = await client.request(account, {
                method: 'post',
                url: '/invoices/query/metadata',
                params: { pageOffset, pageSize: PAGE_SIZE, sortOrder: 'Asc' },
                data: {
                    subjectType,
                    dateRange: { dateType, from, to, ...(permanent && { restrictToPermanentStorageHwmDate: true }) }
                }
            }, reportDelay);
        } catch (error) {
            if (permanent && Number(ksefErrorCode(error)) === 21183) return null;
            throw error;
        }
        assertCurrent();

        const { invoices, hasMore, isTruncated, permanentStorageHwmDate } = response.data;
        if (!Array.isArray(invoices) || typeof hasMore !== 'boolean' || typeof isTruncated !== 'boolean' ||
            invoices.some(invoice => typeof invoice?.ksefNumber !== 'string' || !invoice.ksefNumber ||
                !Number.isFinite(Date.parse(invoice[dateField])))) {
            throw new Error('KSeF zwrócił niekompletne metadane. Zakres wymaga ponownego pobrania.');
        }
        if (permanent && hwm === undefined) {
            hwm = permanentStorageHwmDate;
            if (!Number.isFinite(Date.parse(hwm))) throw new Error('Brak punktu kompletności danych KSeF.');
            if (compareTimestamps(hwm, to) < 0) to = hwm;
        }

        cache.upsertInvoices(account.nip, subjectType, invoices);
        if (!hasMore) return { to, hwm };
        if (isTruncated) {
            const lastDate = invoices.at(-1)?.[dateField];
            if (!lastDate || compareTimestamps(lastDate, from) <= 0 || compareTimestamps(lastDate, to) > 0) {
                throw new Error('KSeF uciął wyniki bez możliwości kontynuacji. Zawęź zakres dat.');
            }
            from = lastDate;
            pageOffset = 0;
        } else {
            pageOffset++;
            if (!invoices.length || pageOffset * PAGE_SIZE >= 10000) {
                throw new Error('KSeF zwrócił niespójną informację o kolejnych stronach.');
            }
        }
        await pause(250);
    }
}

async function synchronizeInvoices({ client, cache, account, subjectType, range, assertCurrent, reportDelay, pause = sleep }) {
    const context = { client, cache, account, subjectType, assertCurrent, reportDelay, pause };
    const now = new Date().toISOString();
    const freshSince = new Date(Date.parse(now) - SYNC_TTL_MS).toISOString();
    const state = cache.getSyncState(account.nip, subjectType);
    if (!state?.synced_at || state.synced_at < freshSince) {
        let checkpoint = state?.last_permanent_storage_date || new Date(Date.parse(now) - DAY_MS).toISOString();
        let hwm = state?.last_hwm_date || null;
        for (const window of windows(checkpoint, now)) {
            const page = await fetchWindow({ ...context, dateType: 'PermanentStorage', range: window });
            if (!page) break;
            checkpoint = page.to;
            hwm = page.hwm;
            if (compareTimestamps(checkpoint, window.to) < 0) break;
        }
        assertCurrent();
        cache.setSyncState(account.nip, subjectType, checkpoint, hwm);
    }

    for (const window of windows(range.from, range.to)) {
        if (cache.isRangeCovered(account.nip, subjectType, 'Invoicing', window.from, window.to, freshSince)) continue;
        await fetchWindow({ ...context, dateType: 'Invoicing', range: window });
        assertCurrent();
        cache.markRangeCovered(account.nip, subjectType, 'Invoicing', window.from, window.to, now);
    }
}

module.exports = { invoicingRange, synchronizeInvoices };
