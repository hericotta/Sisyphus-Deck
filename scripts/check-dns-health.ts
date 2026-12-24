#!/usr/bin/env node
/**
 * DNS + TLS health probe for the configured public hostname.
 * Read-only; needs no credentials. Exit: 0 ok, 1 resolution/TLS failure,
 * 2 blocked (network unreachable/timeout).
 */
import dns from 'node:dns/promises';
import tls from 'node:tls';
import { loadDomainConfig } from './domain-config.ts';

const cfg = loadDomainConfig(process.env);
const json = process.argv.includes('--json');
const timeoutMs = Number(process.env.DNS_HEALTH_TIMEOUT_MS || 15000);

type RecordType = 'A' | 'AAAA' | 'CNAME';
type Records = { [K in RecordType]?: string[] } & { [K in `${RecordType}Error`]?: string };
interface TlsInfo {
  error?: string;
  authorized?: boolean;
  protocol?: string | null;
  issuer?: string | string[] | null;
  validTo?: string | null;
  subjectAltNames?: string[];
}

async function resolveAll(hostname: string) {
  const out: Records = { A: [], AAAA: [], CNAME: [] };
  for (const type of Object.keys(out) as RecordType[]) {
    try {
      const fn = ({ A: 'resolve4', AAAA: 'resolve6', CNAME: 'resolveCname' } as const)[type];
      out[type] = await (dns[fn] as (hostname: string, options: object) => Promise<string[]>)(hostname, { timeout: timeoutMs });
    } catch (error) {
      out[type] = [];
      out[`${type}Error`] = (error as NodeJS.ErrnoException).code || String(error);
    }
  }
  return out;
}

function probeTls(hostname: string) {
  return new Promise<TlsInfo>((resolve) => {
    const socket = tls.connect({ host: hostname, port: 443, servername: hostname, timeout: timeoutMs });
    const done = (value: TlsInfo) => {
      socket.destroy();
      resolve(value);
    };
    socket.once('secureConnect', () => {
      const cert = socket.getPeerCertificate(true);
      done({
        authorized: socket.authorized,
        protocol: socket.getProtocol(),
        issuer: cert?.issuer?.O || cert?.issuer?.CN || null,
        validTo: cert?.valid_to || null,
        subjectAltNames: (cert?.subjectaltname || '').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 8)
      });
    });
    socket.once('timeout', () => done({ error: 'tls-timeout' }));
    socket.once('error', (e: NodeJS.ErrnoException) => done({ error: e.code || String(e) }));
  });
}

const hostname = cfg.hostname;
const records: Records = hostname ? await resolveAll(hostname) : {};
const hasAddress = (records.A?.length || records.AAAA?.length || records.CNAME?.length)! > 0;
const tlsInfo = hostname && !cfg.legacyFallback ? await probeTls(hostname) : await probeTls(hostname);
const tlsOk = tlsInfo && !tlsInfo.error && (tlsInfo.authorized || tlsInfo.validTo);

const result = {
  hostname,
  legacyFallback: cfg.legacyFallback,
  records,
  resolves: hasAddress,
  tls: tlsInfo,
  tlsOk: Boolean(tlsOk)
};

if (json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`hostname: ${hostname}`);
  console.log(`records: ${JSON.stringify(records)}`);
  console.log(`tls: ${JSON.stringify(tlsInfo)}`);
  console.log(hasAddress && tlsOk ? 'PASS: DNS resolves and TLS answers' : 'FAIL: DNS/TLS check failed');
}
if (!hasAddress) process.exit(1);
if (tlsInfo?.error === 'tls-timeout' || tlsInfo?.error === 'ECONNREFUSED' || tlsInfo?.error === 'ENOTFOUND') {
  process.exit(2);
}
process.exit(tlsOk ? 0 : 1);
