import { describe, it, expect } from 'vitest';
import { isAllowedOrigin, isLocalDevOrigin } from '../utils/originAllowlist';

describe('isAllowedOrigin', () => {
  it('matches exact origins only', () => {
    const allowed = ['https://app.example.com'];
    expect(isAllowedOrigin('https://app.example.com', allowed)).toBe(true);
    expect(isAllowedOrigin('https://app.example.com.evil.test', allowed)).toBe(false);
    expect(isAllowedOrigin('http://app.example.com', allowed)).toBe(false);
  });

  it('supports * wildcards and treats dots literally', () => {
    const allowed = ['https://*.example.com'];
    expect(isAllowedOrigin('https://sub.example.com', allowed)).toBe(true);
    expect(isAllowedOrigin('https://a.b.example.com', allowed)).toBe(true);
    // dots in the pattern are literal: these must not match
    expect(isAllowedOrigin('https://evil-example.com', allowed)).toBe(false);
    expect(isAllowedOrigin('https://evil.exampleXcom', allowed)).toBe(false);
    expect(isAllowedOrigin('https://evilXexample.com', allowed)).toBe(false);
  });

  it('rejects unrelated origins', () => {
    expect(isAllowedOrigin('https://evil.test', ['https://app.example.com', 'https://*.example.org'])).toBe(false);
  });
});

describe('isLocalDevOrigin', () => {
  it('accepts localhost and 127.0.0.1 on any port', () => {
    expect(isLocalDevOrigin('http://localhost:3000')).toBe(true);
    expect(isLocalDevOrigin('https://127.0.0.1:5173')).toBe(true);
  });

  it('does not accept lookalike hostnames', () => {
    expect(isLocalDevOrigin('https://localhost.evil.test')).toBe(false);
    expect(isLocalDevOrigin('https://127.0.0.1.evil.test')).toBe(false);
    expect(isLocalDevOrigin('http://192.168.1.5:3000')).toBe(false);
    expect(isLocalDevOrigin('not-a-url')).toBe(false);
  });
});
