const assert = require('node:assert/strict');
const test = require('node:test');
const { InvoiceCache } = require('../invoice-cache');
const { invoicingRange, synchronizeInvoices } = require('../invoice-sync');

const ACCOUNT = { nip: '1111111111', token: 'test-token' };
const RANGE = { from: '2026-03-01T00:00:00.000Z', to: '2026-05-01T00:00:00.000Z' };
const HWM = '2026-05-01T00:00:00.1234567+00:00';

function setup(t, respond, { subjectType = 'Subject2', range = RANGE, syncIsFresh = true } = {}) {
    t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-12-10T12:00:00Z') });
    const cache = new InvoiceCache(':memory:');
    t.after(() => cache.db.close());
    if (syncIsFresh) cache.setSyncState(ACCOUNT.nip, subjectType, HWM, HWM);
    const requests = [];
    return {
        cache,
        requests,
        sync: () => synchronizeInvoices({
            cache, account: ACCOUNT, subjectType, range, assertCurrent() {}, pause: async () => {},
            client: {
                async request(account, options) {
                    assert.equal(account, ACCOUNT);
                    requests.push(options);
                    return { data: respond(options) };
                }
            }
        }),
        search: filters => cache.searchInvoices({
            accountNip: ACCOUNT.nip, subjectType, dateFromIso: range.from, dateToIso: range.to, ...filters
        }),
        isCovered: () => cache.isRangeCovered(ACCOUNT.nip, subjectType, 'Invoicing', range.from, range.to, RANGE.to)
    };
}

function invoice(id, grossAmount, date = '2026-04-04T10:00:00Z') {
    return {
        ksefNumber: id, invoiceNumber: id, invoicingDate: date, permanentStorageDate: date,
        grossAmount, currency: 'EUR',
        seller: { name: 'Sprzedawca', nip: ACCOUNT.nip },
        buyer: { name: 'Nabywca', identifier: { type: 'Nip', value: '2222222222' } }
    };
}

function page(invoices, hasMore = false, isTruncated = false) {
    return { invoices, hasMore, isTruncated };
}

test('pobiera drugą stronę, a kwoty i dane nabywcy filtruje w lokalnej bazie', async t => {
    const fixtures = setup(t, ({ data, params }) => {
        assert.deepEqual(Object.keys(data), ['subjectType', 'dateRange']);
        return params.pageOffset === 0
            ? page(Array.from({ length: 250 }, (_, i) => invoice(`FV-${i}`, 10)), true)
            : page([invoice('duża', 125000), invoice('korekta', -100)]);
    }, { subjectType: 'Subject1' });
    await fixtures.sync();
    assert.deepEqual(fixtures.requests.map(x => x.params.pageOffset), [0, 1]);
    assert.equal(fixtures.isCovered(), true);
    assert.equal(fixtures.search({ amountTo: 99999 }).some(row => row.gross === 125000), false);
    const [large] = fixtures.search({ invoiceNumber: 'duża', contractorNip: '2222222222' });
    assert.deepEqual([large.gross, large.currency, large.sellerName], [125000, 'EUR', 'Nabywca']);
    assert.deepEqual(fixtures.search({ amountTo: 0 }).map(row => row.gross), [-100]);
    await fixtures.sync();
    assert.equal(fixtures.requests.length, 2);
});

test('wznawia ucięte wyniki z pełną precyzją i deduplikuje granicę', async t => {
    const boundary = invoice('wspólna', 50, '2026-04-04T10:00:00.1234567+00:00');
    const fixtures = setup(t, ({ data }) => data.dateRange.from === RANGE.from
        ? page([boundary], true, true)
        : page([boundary, invoice('następna', 200, '2026-04-05T00:00:00Z')]));
    await fixtures.sync();
    assert.equal(fixtures.requests[1].data.dateRange.from, boundary.invoicingDate);
    assert.equal(fixtures.requests[1].params.pageOffset, 0);
    assert.equal(fixtures.search().length, 2);
});

test('nie oznacza zakresu jako kompletnego, gdy API nie pozwala kontynuować', async t => {
    const fixtures = setup(t, () => page([invoice('granica', 50, RANGE.from)], true, true));
    await assert.rejects(fixtures.sync(), /bez możliwości kontynuacji/);
    assert.equal(fixtures.isCovered(), false);
    assert.equal(fixtures.search().length, 1);
});

test('dzieli zakres powyżej 100 dni i respektuje zmianę czasu w Polsce', async t => {
    assert.deepEqual(invoicingRange('2026-03-29', '2026-03-29'), {
        from: '2026-03-28T23:00:00.000Z', to: '2026-03-29T22:00:00.000Z'
    });
    assert.deepEqual(invoicingRange('2026-10-25', '2026-10-25'), {
        from: '2026-10-24T22:00:00.000Z', to: '2026-10-25T23:00:00.000Z'
    });
    const range = invoicingRange('2026-01-01', '2026-05-01');
    const fixtures = setup(t, () => page([]), { range });
    await fixtures.sync();
    const [first, second] = fixtures.requests.map(x => x.data.dateRange);
    assert.equal(Date.parse(first.to) - Date.parse(first.from), 100 * 86400000);
    assert.equal(first.to, second.from);
    assert.equal(second.to, range.to);
});

test('synchronizacja przyrostowa zapisuje potwierdzony punkt nawet po pustej stronie', async t => {
    const fixtures = setup(t, ({ data }) => ({
        ...page([]),
        permanentStorageHwmDate: data.dateRange.dateType === 'PermanentStorage' ? HWM : null
    }), { syncIsFresh: false });
    fixtures.cache.setSyncState(ACCOUNT.nip, 'Subject2', RANGE.from, RANGE.from);
    fixtures.cache.db.exec("UPDATE sync_state SET synced_at = '2025-01-01T00:00:00.000Z'");
    await fixtures.sync();
    assert.equal(fixtures.requests[0].data.dateRange.restrictToPermanentStorageHwmDate, true);
    assert.equal(fixtures.cache.getSyncState(ACCOUNT.nip, 'Subject2').last_permanent_storage_date, HWM);
});

for (const [label, schemaVersion, hasCurrency] of [
    ['2', 2, false],
    ['3 z wydania 2.2.8', 3, false],
    ['3 z poprawki lokalnej', 3, true]
]) {
    test(`migracja schematu ${label} zachowuje faktury i unieważnia stare oznaczenia kompletności`, t => {
        const fixtures = setup(t, () => page([]));
        const { cache } = fixtures;
        cache.upsertInvoices(ACCOUNT.nip, 'Subject2', [invoice('zapisana', 125000)]);
        cache.markRangeCovered(ACCOUNT.nip, 'Subject2', 'Invoicing', RANGE.from, RANGE.to, RANGE.to);
        if (!hasCurrency) cache.db.exec('ALTER TABLE invoice_cache DROP COLUMN currency');
        cache.db.prepare("UPDATE meta SET value = ? WHERE key = 'schema_version'").run(String(schemaVersion));
        cache.init();
        assert.equal(fixtures.isCovered(), false);
        assert.equal(cache.getSyncState(ACCOUNT.nip, 'Subject2'), null);
        const [saved] = fixtures.search();
        assert.equal(saved.gross, 125000);
        assert.equal(saved.currency, hasCurrency ? 'EUR' : null);
    });
}
