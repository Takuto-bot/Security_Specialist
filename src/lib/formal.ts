// 略語の答えの正式名称。関係マップの要素は用語のデータ（formal）を使い、
// それ以外の略語（要素の中の用語・セキュリティの用語）はここの表から引く。
// 表はいずれ用語のデータへ移すとよい（Application チャットと相談）
import { ELEMENTS } from '../data/infra';
import type { Question } from './quiz';

const MORE: Record<string, string> = {
  FQDN: 'Fully Qualified Domain Name',
  TLD: 'Top Level Domain',
  TLS: 'Transport Layer Security',
  HTTPS: 'HyperText Transfer Protocol Secure',
  DNSSEC: 'DNS Security Extensions',
  JSON: 'JavaScript Object Notation',
  CIDR: 'Classless Inter-Domain Routing',
  TTL: 'Time To Live',
  IPsec: 'IP Security',
  OSPF: 'Open Shortest Path First',
  BGP: 'Border Gateway Protocol',
  RIP: 'Routing Information Protocol',
  AS: 'Autonomous System',
  VRRP: 'Virtual Router Redundancy Protocol',
  OUI: 'Organizationally Unique Identifier',
  FCS: 'Frame Check Sequence',
  MTU: 'Maximum Transmission Unit',
  'CSMA/CD': 'Carrier Sense Multiple Access with Collision Detection',
  'CSMA/CA': 'Carrier Sense Multiple Access with Collision Avoidance',
  SSID: 'Service Set Identifier',
  PPP: 'Point-to-Point Protocol',
  ISMS: 'Information Security Management System',
  ISO: 'International Organization for Standardization',
  JIS: 'Japanese Industrial Standards',
  PDCA: 'Plan Do Check Act',
  CSIRT: 'Computer Security Incident Response Team',
  SOC: 'Security Operation Center',
  BCP: 'Business Continuity Plan',
  SLA: 'Service Level Agreement',
  CVE: 'Common Vulnerabilities and Exposures',
  CVSS: 'Common Vulnerability Scoring System',
  WAF: 'Web Application Firewall',
  IDS: 'Intrusion Detection System',
  IPS: 'Intrusion Prevention System',
  DMZ: 'DeMilitarized Zone',
  UTM: 'Unified Threat Management',
  SIEM: 'Security Information and Event Management',
  EDR: 'Endpoint Detection and Response',
  VPN: 'Virtual Private Network',
  SPF: 'Sender Policy Framework',
  DKIM: 'DomainKeys Identified Mail',
  DMARC: 'Domain-based Message Authentication, Reporting and Conformance',
  WPA3: 'Wi-Fi Protected Access 3',
  SSO: 'Single Sign-On',
  OAuth: 'Open Authorization',
  SAML: 'Security Assertion Markup Language',
  RADIUS: 'Remote Authentication Dial In User Service',
  PKI: 'Public Key Infrastructure',
  AES: 'Advanced Encryption Standard',
  RSA: 'Rivest Shamir Adleman',
  'SHA-256': 'Secure Hash Algorithm 256-bit',
  XSS: 'Cross-Site Scripting',
  CSRF: 'Cross-Site Request Forgery',
  APT: 'Advanced Persistent Threat',
  MITB: 'Man-In-The-Browser',
  SSRF: 'Server-Side Request Forgery',
  XXE: 'XML External Entity',
  CSP: 'Content Security Policy',
  HSTS: 'HTTP Strict Transport Security',
  CAPTCHA: 'Completely Automated Public Turing test to tell Computers and Humans Apart',
  DLP: 'Data Loss Prevention',
  NAC: 'Network Access Control',
  CASB: 'Cloud Access Security Broker',
  SASE: 'Secure Access Service Edge',
  MDM: 'Mobile Device Management',
  SBOM: 'Software Bill Of Materials',
  TPM: 'Trusted Platform Module',
  HSM: 'Hardware Security Module',
  FIDO: 'Fast IDentity Online',
  HMAC: 'Hash-based Message Authentication Code',
  CRL: 'Certificate Revocation List',
  OCSP: 'Online Certificate Status Protocol',
  'SHA-3': 'Secure Hash Algorithm 3',
  MD5: 'Message Digest 5',
  CRYPTREC: 'CRYPTography Research and Evaluation Committees',
  KDC: 'Key Distribution Center',
  EAP: 'Extensible Authentication Protocol',
  OIDC: 'OpenID Connect',
  JWT: 'JSON Web Token',
  'S/MIME': 'Secure / Multipurpose Internet Mail Extensions',
  PGP: 'Pretty Good Privacy',
  SSH: 'Secure SHell',
  FTP: 'File Transfer Protocol',
  SMTP: 'Simple Mail Transfer Protocol',
  POP3: 'Post Office Protocol version 3',
  IMAP4: 'Internet Message Access Protocol version 4',
  'SMTP-AUTH': 'SMTP AUTHentication',
  OP25B: 'Outbound Port 25 Blocking',
  SNMP: 'Simple Network Management Protocol',
  LDAP: 'Lightweight Directory Access Protocol',
  NAPT: 'Network Address Port Translation',
  CDN: 'Content Delivery Network',
  SDN: 'Software-Defined Networking',
  IPv4: 'Internet Protocol version 4',
  STP: 'Spanning Tree Protocol',
  'JPCERT/CC': 'Japan Computer Emergency Response Team Coordination Center',
  IPA: 'Information-technology Promotion Agency, Japan',
  NISC: 'National center of Incident readiness and Strategy for Cybersecurity',
  NIST: 'National Institute of Standards and Technology',
  ISMAP: 'Information system Security Management and Assessment Program',
  GDPR: 'General Data Protection Regulation',
  JVN: 'Japan Vulnerability Notes',
  RPO: 'Recovery Point Objective',
  RTO: 'Recovery Time Objective',
};

/** 略語の答えなら正式名称（英語と、あれば日本語）。略語でない答え・正式名称が答えと同じものは null */
export function formalOf(q: Question): { en: string; ja?: string } | null {
  const a = q.answer.join('');
  if (!/^[A-Za-z0-9./-]+$/.test(a) || !/[A-Z]{2}/.test(a)) return null;
  const e = ELEMENTS[q.id];
  if (e?.formal) {
    const en = e.formal[0].split('・')[0].trim();
    return en && en.toUpperCase() !== a.toUpperCase() ? { en, ja: e.formal[1] } : null;
  }
  return MORE[a] ? { en: MORE[a] } : null;
}

/**
 * 略語の文字が、正式名称のどの単語の頭にあたるか（左から順に探す）。
 * 返すのは [答えの何文字目, 正式名称の何文字目] の組
 */
export function initials(abbr: string[], en: string): [number, number][] {
  const heads: number[] = [];
  for (let i = 0; i < en.length; i++) if (/[A-Za-z0-9]/.test(en[i]) && (i === 0 || /[\s\-/,]/.test(en[i - 1]))) heads.push(i);
  const out: [number, number][] = [];
  let h = 0;
  abbr.forEach((c, i) => {
    if (!/[A-Za-z0-9]/.test(c)) return;
    for (let j = h; j < heads.length; j++) {
      if (en[heads[j]].toUpperCase() === c.toUpperCase()) {
        out.push([i, heads[j]]);
        h = j + 1;
        return;
      }
    }
  });
  return out;
}
