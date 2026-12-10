const fs = require('node:fs');
const { randomUUID } = require('node:crypto');

function readHistory(file) {
    try {
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (error) {
        if (error.code === 'ENOENT') return {};
        throw error;
    }
}

function getPliHistory(file) {
    const history = readHistory(file);
    return {
        exportedPli: history.exportedPli ?? [],
        manualTransfers: history.manualTransfers ?? {}
    };
}

function recordPliResult(file, { exported, skipped }) {
    const history = readHistory(file);
    const exportedNumbers = new Set([...(history.exportedPli ?? []), ...exported]);
    const manualTransfers = new Map(Object.entries(history.manualTransfers ?? {}));

    for (const { ksefNumber, reason } of skipped) {
        if (!exportedNumbers.has(ksefNumber)) manualTransfers.set(ksefNumber, reason);
    }
    for (const ksefNumber of exportedNumbers) manualTransfers.delete(ksefNumber);

    const result = { exportedPli: [...exportedNumbers], manualTransfers: Object.fromEntries(manualTransfers) };
    const tempFile = `${file}.${randomUUID()}.tmp`;
    try {
        fs.writeFileSync(tempFile, JSON.stringify({ ...history, ...result }), { encoding: 'utf8', flag: 'wx' });
        fs.renameSync(tempFile, file);
    } catch (error) {
        fs.rmSync(tempFile, { force: true });
        throw error;
    }
    return result;
}

module.exports = { getPliHistory, recordPliResult };
