const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { getPliHistory, recordPliResult } = require('../pli-history');

const renderer = fs.readFileSync(path.join(__dirname, '..', 'render-invoices.js'), 'utf8');
const sampleInvoice = { NrRB: '11111111111111111111111111', P_15: '125.00', P_2: 'FV/TEST', Nazwa: 'Odbiorca' };

function historyFile(t) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ksef-pli-test-'));
    const file = path.join(dir, 'history.json');
    t.after(() => {
        fs.rmSync(file, { force: true });
        fs.rmdirSync(dir);
    });
    return file;
}

function simulateExport(file, invoices, saveResult) {
    const badges = Object.fromEntries(Object.keys(invoices).map(ksef => [ksef, { dataset: { pliStatus: ksef } }]));
    const checkboxes = Object.keys(invoices).map(value => ({ value, checked: true }));
    const button = { innerText: 'Paczka PLI' };
    const container = { querySelectorAll: () => Object.values(badges) };
    const savedFiles = [];
    const messages = [];
    const context = vm.createContext({
        document: {
            querySelectorAll: selector => selector === '.row-cb:checked' ? checkboxes.filter(box => box.checked) : checkboxes,
            getElementById: id => ({ 'bulk-pli-btn': button, 'results-container': container })[id]
        },
        DOMParser: class {
            parseFromString(xml) {
                return {
                    querySelector: () => null,
                    getElementsByTagName: () => Object.entries(JSON.parse(xml))
                        .map(([localName, textContent]) => ({ localName, nodeName: localName, textContent }))
                };
            }
        },
        alert: message => messages.push(message),
        window: { api: {
            getKSeFData: async () => ({ success: true, accounts: [{ bankAccount: '22222222222222222222222222' }] }),
            getInvoiceXml: async number => invoices[number]
                ? { success: true, xmlString: JSON.stringify(invoices[number]) }
                : { success: false },
            saveTextFile: async data => { savedFiles.push(data); return saveResult; },
            recordPliResult: async result => ({ success: true, ...recordPliResult(file, result) })
        } }
    });
    vm.runInContext(renderer, context);
    return { run: context.window.downloadSelectedPli, badges, checkboxes, savedFiles, messages, button };
}

test('paczka częściowa od razu pokazuje W PLI i ręczny przelew we właściwych wierszach', async t => {
    const file = historyFile(t);
    const { run, badges, checkboxes, savedFiles } = simulateExport(file, {
        included: sampleInvoice,
        noBankAccount: { ...sampleInvoice, NrRB: '' },
        unavailable: null
    }, { success: true, path: 'test.pli' });

    await run();
    assert.equal(savedFiles.length, 1);
    assert.equal(savedFiles[0].content.trimEnd().split('\n').length, 1);
    assert.ok(checkboxes.every(box => !box.checked));
    assert.equal(badges.included.textContent, 'W PLI');
    assert.equal(badges.noBankAccount.textContent, 'Wymaga ręcznego przelewu');
    assert.match(badges.noBankAccount.title, /Brak rachunku odbiorcy/);
    assert.match(badges.unavailable.title, /Nie udało się pobrać/);
    assert.deepEqual(getPliHistory(file).exportedPli, ['included']);
    assert.deepEqual(Object.keys(getPliHistory(file).manualTransfers), ['noBankAccount', 'unavailable']);
});

test('oznacza pominiętą fakturę, nawet gdy żadna faktura nie trafiła do paczki', async t => {
    const file = historyFile(t);
    const { run, badges, savedFiles, button } = simulateExport(file, { unavailable: null });
    await run();
    assert.equal(savedFiles.length, 0);
    assert.equal(badges.unavailable.textContent, 'Wymaga ręcznego przelewu');
    assert.equal(button.disabled, false);
});

test('anulowany zapis nie oznacza przygotowanej faktury jako wyeksportowanej', async t => {
    const file = historyFile(t);
    const { run, badges } = simulateExport(file, {
        prepared: sampleInvoice, unavailable: null
    }, { success: false, error: 'Anulowano zapis' });
    await run();
    assert.equal(badges.prepared.hidden, true);
    assert.equal(badges.unavailable.textContent, 'Wymaga ręcznego przelewu');
    assert.deepEqual(getPliHistory(file).exportedPli, []);
});

test('ponowny udany eksport zastępuje status ręczny i zachowuje starszą historię W PLI', async t => {
    const file = historyFile(t);
    fs.writeFileSync(file, JSON.stringify({ exportedPli: ['legacy'] }), 'utf8');
    recordPliResult(file, {
        exported: [],
        skipped: [{ ksefNumber: 'legacy', reason: 'Brak XML' }, { ksefNumber: 'retried', reason: 'Brak XML' }]
    });
    const { run, badges } = simulateExport(file, { retried: sampleInvoice }, { success: true, path: 'test.pli' });
    await run();
    assert.equal(badges.retried.textContent, 'W PLI');
    assert.deepEqual(getPliHistory(file), { exportedPli: ['legacy', 'retried'], manualTransfers: {} });
});
