/* eslint-disable @typescript-eslint/no-explicit-any */

declare module '@playwright/test' {
  export type Page = any;
  export const expect: any;
  export const test: any;
  export function defineConfig(config: any): any;
}
