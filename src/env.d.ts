/// <reference types="astro/client" />

import type { SessionUser } from './lib/types';

declare global {
  namespace App {
    interface Locals {
      user: SessionUser | null;
    }
  }
}

export {};
