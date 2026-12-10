const { constants, publicEncrypt, X509Certificate } = require('node:crypto');
const { setTimeout: sleep } = require('node:timers/promises');

const BASE_URL = 'https://api.ksef.mf.gov.pl/v2';

function ksefErrorCode(error) {
    const body = error.response?.data;
    return body?.exception?.exceptionDetailList?.[0]?.exceptionCode ?? body?.errors?.[0]?.code;
}

function formatKsefError(error) {
    const status = error.response?.status;
    if (!status) return error.message;
    const code = ksefErrorCode(error);
    if (status === 401) return 'KSeF odrzucił uwierzytelnienie (HTTP 401). Sprawdź token KSeF.';
    if (status === 403) return 'Brak dostępu w KSeF (HTTP 403). Sprawdź uprawnienie do odczytu faktur.';
    if (status === 429) return 'KSeF ograniczył liczbę zapytań (HTTP 429). Spróbuj ponownie później.';
    const body = error.response.data;
    const description = body?.exception?.exceptionDetailList?.[0]?.exceptionDescription ?? body?.title;
    return ['KSeF (HTTP ' + status + ')', code, description].filter(Boolean).join(' — ');
}

function retryDelay(error, attempt) {
    const header = error.response?.headers?.['retry-after'];
    if (header != null && /^\d+$/.test(String(header).trim())) return Number(header) * 1000;
    const date = Date.parse(header);
    return Number.isFinite(date) ? Math.max(0, date - Date.now()) : 1000 * (2 ** attempt);
}

function bearer(token) {
    return { Authorization: `Bearer ${token}` };
}

function createKsefClient(axios, decryptToken, wait = sleep) {
    const http = axios.create({ baseURL: BASE_URL, timeout: 30000, maxRedirects: 0 });
    const sessions = new Map();
    const tokenIsCurrent = token => token?.token && Date.parse(token.validUntil) > Date.now() + 30000;

    async function authenticate(account) {
        const { data: certificates } = await http.get('/security/public-key-certificates');
        const now = Date.now();
        const certificate = certificates
            .filter(cert => cert.publicKeyId && cert.usage?.includes('KsefTokenEncryption') &&
                Date.parse(cert.validFrom) <= now && now < Date.parse(cert.validTo))
            .sort((a, b) => Date.parse(b.validFrom) - Date.parse(a.validFrom))[0];
        if (!certificate) throw new Error('KSeF nie udostępnił ważnego klucza do szyfrowania tokenu.');

        const contextIdentifier = { type: 'Nip', value: account.nip };
        const { data: { challenge, timestampMs } } = await http.post('/auth/challenge', { contextIdentifier });
        const key = new X509Certificate(Buffer.from(certificate.certificate, 'base64')).publicKey;
        const encryptedToken = publicEncrypt({
            key,
            padding: constants.RSA_PKCS1_OAEP_PADDING,
            oaepHash: 'sha256'
        }, Buffer.from(`${decryptToken(account.token)}|${timestampMs}`, 'utf8')).toString('base64');
        const { data: { referenceNumber, authenticationToken } } = await http.post('/auth/ksef-token', {
            challenge, contextIdentifier, encryptedToken, publicKeyId: certificate.publicKeyId
        });
        const headers = bearer(authenticationToken.token);
        for (let attempt = 0; attempt < 15; attempt++) {
            await wait(1000);
            const { data: { status } } = await http.get(`/auth/rev2/${encodeURIComponent(referenceNumber)}`, { headers });
            if (status.code === 200) {
                const { data } = await http.post('/auth/token/redeem', null, { headers });
                return data;
            }
            if (status.code !== 100) {
                throw new Error(`Uwierzytelnienie KSeF (kod ${status.code}): ${status.description}`);
            }
        }
        throw new Error('KSeF nie zakończył uwierzytelnienia w wyznaczonym czasie.');
    }

    async function renew(account, session) {
        if (tokenIsCurrent(session.refreshToken)) {
            try {
                const { data } = await http.post('/auth/token/refresh', null, {
                    headers: bearer(session.refreshToken.token)
                });
                return data;
            } catch (error) {
                if (![400, 401, 403].includes(error.response?.status)) throw error;
                session.refreshToken = null;
            }
        }
        return authenticate(account);
    }

    async function accessToken(account, rejectedToken) {
        const key = `${account.nip}:${account.token}`;
        if (!sessions.has(key)) sessions.set(key, {});
        const session = sessions.get(key);
        if (session.accessToken?.token === rejectedToken) session.accessToken = null;
        if (tokenIsCurrent(session.accessToken)) return session.accessToken.token;
        if (!session.pending) {
            session.pending = renew(account, session).then(tokens => {
                session.accessToken = tokens.accessToken;
                if (tokens.refreshToken) session.refreshToken = tokens.refreshToken;
                if (!session.accessToken?.token || !Number.isFinite(Date.parse(session.accessToken.validUntil))) {
                    throw new Error('KSeF nie zwrócił ważnego tokenu dostępu.');
                }
                return session.accessToken.token;
            }).finally(() => { session.pending = null; });
        }
        return session.pending;
    }

    async function request(account, options, reportDelay) {
        let retriedUnauthorized = false;
        let rejectedToken;
        let rateRetries = 0;
        while (true) {
            let token;
            try {
                token = await accessToken(account, rejectedToken);
                return await http.request({
                    ...options,
                    headers: { ...options.headers, ...bearer(token) }
                });
            } catch (error) {
                if (token && error.response?.status === 401 && !retriedUnauthorized) {
                    retriedUnauthorized = true;
                    rejectedToken = token;
                    continue;
                }
                if (error.response?.status !== 429 || rateRetries >= 3) throw error;
                const delay = Math.max(1000, retryDelay(error, rateRetries++));
                if (delay > 60000) {
                    throw new Error(`Limit zapytań KSeF. Spróbuj ponownie za około ${Math.ceil(delay / 60_000)} min.`);
                }
                reportDelay?.(delay);
                await wait(delay);
            }
        }
    }

    return {
        request,
        clearSessions: () => sessions.clear()
    };
}

module.exports = { createKsefClient, formatKsefError, ksefErrorCode };
