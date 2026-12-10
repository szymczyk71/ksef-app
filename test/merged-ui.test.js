const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

function loadRenderer(file, globals) {
    const context = vm.createContext({ ...globals });
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), context);
    return context;
}

test('drukowanie z podglądu wysyła HTML aktualnie otwartej faktury', async () => {
    const frame = { srcdoc: '<html><body>FV/TEST</body></html>' };
    const printed = [];
    const context = loadRenderer('pdf-generator.js', {
        window: { api: { printKsefHtml: async html => { printed.push(html); return { success: true }; } } },
        document: { getElementById: id => id === 'invoice-preview-frame' ? frame : null }
    });
    await context.window.printInvoicePreview();
    assert.deepEqual(printed, [frame.srcdoc]);
});

test('eksport PLI mieści nazwę odbiorcy w czterech liniach', () => {
    const context = loadRenderer('render-invoices.js', { window: {} });
    const nameLines = ['A', 'B', 'C', 'D'].map(char => char.repeat(35));
    const beneficiary = context.buildBeneficiaryLines(nameLines.join(' '), 'Adres odbiorcy');
    assert.equal(beneficiary.lines.join('|'), nameLines.join('|'));
    assert.equal(beneficiary.wasNameTruncated, false);
});
