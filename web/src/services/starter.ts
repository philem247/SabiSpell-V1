import { Config } from '../config';

// Own storage key so reset() cannot clear it. Weak without a server (the player can clear site data); Phase 2 enforces it.
export function hasStarterGrant(): boolean {
  try {
    return localStorage.getItem(Config.STORAGE_KEYS.STARTER) === '1';
  } catch {
    return false;
  }
}

export function markStarterGrant(): void {
  try {
    localStorage.setItem(Config.STORAGE_KEYS.STARTER, '1');
  } catch {
    // Storage blocked or full: the grant just is not remembered.
  }
}
