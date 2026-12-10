const assert = require('node:assert/strict');
const { X509Certificate } = require('node:crypto');
const test = require('node:test');
const { rootCertificates } = require('node:tls');
const { createKsefClient } = require('../ksef-client');

const ACCOUNT = { nip: '1111111111', token: 'test-encrypted-token' };
const NOW = new Date('2026-12-10T12:00:00Z');
const TOKEN = { token: 'access-1', validUntil: '2026-12-10T12:15:00Z' };
const REFRESH = { token: 'refresh-1', validUntil: '2026-12-11T12:00:00Z' };
const CERT = rootCertificates.map(pem => new X509Certificate(pem))
    .find(cert => cert.publicKey.asymmetricKeyType === 'rsa').raw.toString('base64');

function setup(t, answer) {
    t.mock.timers.enable({ apis: ['Date'], now: NOW });
    const waits = [];
    const requests = [];
    const cert = {
        certificate: CERT, publicKeyId: 'current-public-key',
        usage: ['KsefTokenEncryption'],
        validFrom: '2026-12-01T00:00:00Z', validTo: '2027-01-01T00:00:00Z'
    };
    const http = {
        async get(url, options) {
            if (url === '/security/public-key-certificates') {
                return { data: [{ ...cert, publicKeyId: 'expired', validTo: cert.validFrom }, cert] };
            }
            assert.equal(url, '/auth/rev2/test-auth-ref');
            assert.equal(options.headers.Authorization, 'Bearer initial-token');
            return { data: { status: { code: 200 } } };
        },
        async post(url, data, options) {
            if (url === '/auth/challenge') {
                assert.deepEqual(data.contextIdentifier, { type: 'Nip', value: ACCOUNT.nip });
                return { data: { challenge: 'test-challenge', timestampMs: +NOW } };
            }
            if (url === '/auth/ksef-token') {
                assert.equal(data.challenge, 'test-challenge');
                assert.equal(data.publicKeyId, cert.publicKeyId);
                assert.ok(Buffer.from(data.encryptedToken, 'base64').length >= 256);
                return { data: { referenceNumber: 'test-auth-ref', authenticationToken: { token: 'initial-token' } } };
            }
            if (url === '/auth/token/redeem') {
                assert.equal(options.headers.Authorization, 'Bearer initial-token');
                return { data: { accessToken: TOKEN, refreshToken: REFRESH } };
            }
            assert.equal(url, '/auth/token/refresh');
            assert.equal(options.headers.Authorization, 'Bearer refresh-1');
            return { data: { accessToken: { ...TOKEN, token: 'access-2' } } };
        },
        async request(options) {
            requests.push(options);
            return answer(requests.length);
        }
    };
    const client = createKsefClient({ create(options) {
        assert.equal(options.baseURL, 'https://api.ksef.mf.gov.pl/v2');
        assert.equal(options.maxRedirects, 0);
        return http;
    } }, () => 'test-token', async delay => { waits.push(delay); });
    return { client, requests, waits };
}

function httpError(status, headers = {}) {
    return Object.assign(new Error(`HTTP ${status}`), { response: { status, headers } });
}

test('używa bieżącego klucza KSeF i odnawia dostęp po HTTP 401', async t => {
    const { client, requests } = setup(t, attempt => {
        if (attempt === 1) throw httpError(401);
        return { data: 'ok' };
    });
    const response = await client.request(ACCOUNT, { method: 'get', url: '/invoices/ksef/test' });
    assert.equal(response.data, 'ok');
    assert.deepEqual(requests.map(request => request.headers.Authorization), ['Bearer access-1', 'Bearer access-2']);
});

test('ponawia wywołanie po czasie wskazanym w Retry-After', async t => {
    const { client, requests, waits } = setup(t, attempt => {
        if (attempt === 1) throw httpError(429, { 'retry-after': '7' });
        return { data: 'ok' };
    });
    const reported = [];
    const response = await client.request(ACCOUNT, { method: 'post', url: '/invoices/query/metadata' },
        delay => reported.push(delay));
    assert.equal(response.data, 'ok');
    assert.equal(requests.length, 2);
    assert.deepEqual(waits, [1000, 7000]);
    assert.deepEqual(reported, [7000]);
});
