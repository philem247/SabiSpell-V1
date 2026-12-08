import { beforeEach, describe, expect, it } from 'vitest';
import { hasStarterGrant, markStarterGrant } from './starter';

beforeEach(() => localStorage.clear());

describe('starter grant flag', () => {
  it('is false until marked, then true', () => {
    expect(hasStarterGrant()).toBe(false);
    markStarterGrant();
    expect(hasStarterGrant()).toBe(true);
  });

  it('does not throw when storage is unavailable', () => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = () => {
      throw new Error('blocked');
    };
    expect(hasStarterGrant()).toBe(false);
    Storage.prototype.getItem = original;
  });
});
