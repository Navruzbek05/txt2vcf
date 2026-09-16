// Pure contact-parsing logic — no DOM. Shared by index.html (<script>) and Node tests.
(function (root) {
  'use strict';

  // Cleans a phone string down to a normalized form, optionally prefixing a
  // configurable country code onto bare national numbers.
  function normalizePhone(phone, opts) {
    opts = opts || {};
    if (!phone) return '';
    const hasPlus = phone.trim().startsWith('+');
    const digits = phone.replace(/\D/g, '');
    if (hasPlus) return '+' + digits;

    const code = (opts.countryCode || '').replace(/\D/g, '');
    const nationalLength = Number(opts.nationalLength) || 0;
    if (opts.enabled && code && nationalLength) {
      if (digits.length === nationalLength) return '+' + code + digits;
      if (digits.startsWith(code) && digits.length === nationalLength + code.length) {
        return '+' + digits;
      }
    }
    return digits;
  }

  function isUnusualLength(phone) {
    if (!phone) return false;
    const digits = phone.replace(/\D/g, '');
    return ![9, 12, 13].includes(digits.length) && digits.length > 0;
  }

  // A comma/semicolon-separated token made up only of phone-ish characters.
  function isPhoneToken(tok) {
    const t = tok.trim();
    if (!/^[+]?[\d\s\-()]+$/.test(t)) return false;
    const digits = t.replace(/\D/g, '');
    return digits.length >= 7 && digits.length <= 15;
  }

  // Splits a matched "digits/spaces/dashes" blob into 1-2 phone numbers.
  // Handles both a single number written in spaced groups ("90 123 45 67")
  // and two full numbers separated only by a space ("901234567 902345678").
  function extractPhonesFromBlob(blob) {
    const words = blob.split(/\s+/).filter(Boolean);
    if (words.length <= 1) return words;
    const large = words.filter((w) => w.replace(/\D/g, '').length >= 7);
    if (large.length >= 1) return large.slice(0, 2);
    return [words.join('')];
  }

  // Parses one line of free-form text into { name, phone1, phone2, email }.
  // Fields can appear in any order; see README "How it works" for the heuristics.
  function parseLine(line, normalizeOpts) {
    let working = (line || '').trim();
    if (!working) return null;

    const emailRe = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
    let email = '';
    const emailMatch = working.match(emailRe);
    if (emailMatch) {
      email = emailMatch[0];
      working = working.replace(emailMatch[0], ' ').trim();
    }

    let phones = [];
    let nameParts = [];

    if (/[,;]/.test(working)) {
      const tokens = working.split(/[,;]+/).map((t) => t.trim()).filter(Boolean);
      tokens.forEach((tok) => {
        if (isPhoneToken(tok) && phones.length < 2) phones.push(tok);
        else nameParts.push(tok);
      });
    } else {
      const blobRe = /\+?\d[\d\s\-()]*\d/;
      const m = working.match(blobRe);
      if (m) {
        const digitsTotal = m[0].replace(/\D/g, '').length;
        if (digitsTotal >= 7) {
          phones = extractPhonesFromBlob(m[0]).slice(0, 2);
          working = working.replace(m[0], ' ');
        }
      }
      if (working.trim()) nameParts.push(working.trim());
    }

    let name = nameParts.join(' ').replace(/\s{2,}/g, ' ').trim();
    const phone1 = phones[0] ? normalizePhone(phones[0], normalizeOpts) : '';
    const phone2 = phones[1] ? normalizePhone(phones[1], normalizeOpts) : '';

    if (!name && !phone1 && !email) return null;
    if (!name) name = phone1 || email || 'Без имени';

    return { name, phone1, phone2, email };
  }

  function escapeHtml(s) {
    return (s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Builds a VERSION:3.0 vCard deck (CRLF line endings) from a list of contacts.
  function buildVCard(list) {
    return list.map((c) => {
      const parts = c.name.split(/\s+/).filter(Boolean);
      const family = parts[0] || '';
      const given = parts[1] || '';
      const middle = parts.slice(2).join(' ');
      let lines = ['BEGIN:VCARD', 'VERSION:3.0'];
      lines.push(`N:${family};${given};${middle};;`);
      lines.push(`FN:${c.name}`);
      if (c.phone1) lines.push(`TEL;TYPE=CELL:${c.phone1}`);
      if (c.phone2) lines.push(`TEL;TYPE=CELL:${c.phone2}`);
      if (c.email) lines.push(`EMAIL;TYPE=INTERNET:${c.email}`);
      lines.push('END:VCARD');
      return lines.join('\r\n');
    }).join('\r\n') + '\r\n';
  }

  const api = { normalizePhone, isUnusualLength, isPhoneToken, extractPhonesFromBlob, parseLine, buildVCard, escapeHtml };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.txt2vcf = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
