import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function read(rel: string): string {
  return readFileSync(path.join(root, rel), 'utf8');
}

describe('scaffold theme and tap targets (Requirement 9.1)', () => {
  it('uses the dark class strategy for the theme toggle', () => {
    expect(read('tailwind.config.js')).toContain("darkMode: 'class'");
  });

  it('defines a neutral slate base palette with blue accents', () => {
    const config = read('tailwind.config.js');
    expect(config).toContain('warm');
    expect(config).toMatch(/50: '#f8fafc'/);
    expect(config).toContain('accent');
    expect(config).toMatch(/500: '#3b82f6'/);
  });

  it('enforces the 44px minimum tap target for buttons', () => {
    const css = read('src/index.css');
    expect(css).toContain('.tap-target');
    expect(css).toContain('44px');
    expect(css).toMatch(/button\s*\{/);
  });

  it('includes lucide-react and Tailwind as dependencies', () => {
    const pkg = JSON.parse(read('package.json')) as {
      dependencies: Record<string, string>;
      devDependencies: Record<string, string>;
    };
    expect(Object.keys(pkg.dependencies)).toContain('lucide-react');
    expect({ ...pkg.dependencies, ...pkg.devDependencies }).toHaveProperty('tailwindcss');
  });

  it('exposes a shared Button component built on the tap-target class', () => {
    const source = read('src/components/Button.tsx');
    expect(source).toContain('tap-target');
    expect(source).toContain('ButtonVariant');
  });
});
