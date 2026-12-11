#!/usr/bin/env node
// One browser pass over every route in the spec's affected-screens list, at two
// viewports. It runs axe-core (the a11y check) and writes screenshots that
// design-quality reads. The screenshots are input for the AI, not for the human
// report.
//
// Usage:
//   node <found>/scripts/screenshots.mjs --base http://localhost:3000 \
//     --routes /dashboard,/settings --out work/<feature>/out/screens \
//     [--axe] [--no-images] [--login /login] [--wait load]
//
// --login signs in first with a test account, then visits the routes signed in.
//   The account comes from FOUND_TEST_EMAIL and FOUND_TEST_PASSWORD. Use a
//   local or test account only. --email-field and --password-field override the
//   default field selectors.
// --no-images skips writing the PNGs. Routes are still visited and axe still runs.
//
// A route that redirects anywhere (most often to sign-in) is reported as a
// failure, so a login page never gets checked in place of the real screen.
//
// Exits 1 if any route fails to load, redirects to sign-in, or (with --axe) has
// critical or serious violations. Exits 2 when Playwright, axe or the test
// account is missing, which is a Stage 0 job.
// Playwright and @axe-core/playwright are resolved from the project's own
// node_modules (the current directory), not from where this script lives.

import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const VIEWPORTS = [
  { name: 'mobile', width: 390, height: 844 },
  { name: 'desktop', width: 1440, height: 900 },
];

function arg(name, fallback = null) {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
}

const base = arg('base');
const routes = (arg('routes') ?? '/').split(',').map((r) => r.trim()).filter(Boolean);
const outDir = arg('out', 'out/screens');
const waitUntil = arg('wait', 'load');
const loginRoute = arg('login');
const emailField = arg('email-field', 'input[type="email"], input[name="email"], input[autocomplete="username"]');
const passwordField = arg('password-field', 'input[type="password"]');
const withAxe = process.argv.includes('--axe');
const noImages = process.argv.includes('--no-images');

if (!base) {
  console.error('usage: screenshots.mjs --base <url> --routes /a,/b --out <dir> [--axe] [--no-images] [--login /login]');
  process.exit(2);
}

// Resolve from the project first (cwd), then from wherever this script is installed.
const projectRequire = createRequire(join(process.cwd(), 'package.json'));
async function load(name) {
  try {
    return await import(pathToFileURL(projectRequire.resolve(name)).href);
  } catch {
    return await import(name);
  }
}

let chromium, AxeBuilder;
try {
  const pw = await load('playwright');
  chromium = pw.chromium ?? pw.default?.chromium;
  if (!chromium) throw new Error('no chromium export');
} catch {
  console.error('playwright is not installed in this project. Standing up the browser pass is a Stage 0 task.');
  process.exit(2);
}
if (withAxe) {
  try {
    const axe = await load('@axe-core/playwright');
    AxeBuilder = axe.default?.default ?? axe.default ?? axe.AxeBuilder;
    if (typeof AxeBuilder !== 'function') throw new Error('no AxeBuilder export');
  } catch {
    console.error('@axe-core/playwright is not installed in this project. Add it in Stage 0, or drop --axe.');
    process.exit(2);
  }
}

const email = process.env.FOUND_TEST_EMAIL;
const password = process.env.FOUND_TEST_PASSWORD;
if (loginRoute && (!email || !password)) {
  console.error('--login needs FOUND_TEST_EMAIL and FOUND_TEST_PASSWORD (a local or test account). Setting them is a Stage 0 task.');
  process.exit(2);
}

const slug = (route) => (route === '/' ? 'index' : route.replace(/^\/+|\/+$/g, '').replace(/\//g, '-'));
const loginPath = loginRoute ? new URL(loginRoute, base).pathname : null;

await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const captured = [];
const violations = [];
let failed = 0;

// Sign in once, then reuse the session for every viewport.
let storageState;
if (loginRoute) {
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    await page.goto(new URL(loginRoute, base).toString(), { waitUntil, timeout: 30_000 });
    await page.locator(emailField).first().fill(email);
    await page.locator(passwordField).first().fill(password);
    await Promise.all([
      page.waitForURL((u) => new URL(u).pathname !== loginPath, { timeout: 30_000 }),
      page.locator(passwordField).first().press('Enter'),
    ]);
    storageState = await context.storageState();
    console.log(`ok   signed in as test account, now at ${new URL(page.url()).pathname}`);
  } catch (err) {
    console.error(`FAIL sign-in at ${loginRoute} -> ${err.message.split('\n')[0]}`);
    await browser.close();
    process.exit(1);
  }
  await context.close();
}

for (const viewport of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 2,
    ...(storageState ? { storageState } : {}),
  });

  for (const route of routes) {
    const page = await context.newPage();
    const url = new URL(route, base).toString();
    const file = noImages ? null : join(outDir, `${slug(route)}-${viewport.name}.png`);

    try {
      const response = await page.goto(url, { waitUntil, timeout: 30_000 });
      if (response && response.status() >= 400) {
        console.error(`FAIL ${url} -> HTTP ${response.status()}`);
        failed++;
        await page.close();
        continue;
      }
      const landed = new URL(page.url()).pathname;
      if (landed !== new URL(url).pathname) {
        const why = landed === loginPath || /log-?in|sign-?in|auth/i.test(landed)
          ? 'redirected to sign-in; pass --login, or the session did not reach this screen'
          : `redirected to ${landed}; list the route it lands on instead`;
        console.error(`FAIL ${url} -> ${why}`);
        failed++;
        await page.close();
        continue;
      }

      if (!noImages) {
        await page.screenshot({ path: file, fullPage: true });
      }
      captured.push({ route, viewport: viewport.name, file });
      console.log(`ok   ${viewport.name.padEnd(7)} ${route}${file ? ` -> ${file}` : ' (no image)'}`);

      if (withAxe) {
        const { violations: found } = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        for (const v of found) {
          violations.push({
            route,
            viewport: viewport.name,
            id: v.id,
            impact: v.impact,
            help: v.help,
            nodes: v.nodes.map((n) => n.target.join(' ')).slice(0, 5),
          });
        }
      }
    } catch (err) {
      console.error(`FAIL ${url} -> ${err.message.split('\n')[0]}`);
      failed++;
    }

    await page.close();
  }

  await context.close();
}

await browser.close();

await writeFile(join(outDir, 'manifest.json'), JSON.stringify({ base, captured }, null, 2));

if (withAxe) {
  await writeFile(join(outDir, 'a11y.json'), JSON.stringify(violations, null, 2));
  const serious = violations.filter((v) => v.impact === 'critical' || v.impact === 'serious');
  console.log(`\naxe: ${violations.length} violation(s), ${serious.length} critical/serious`);
  for (const v of serious) {
    console.error(`  ${v.impact.padEnd(8)} ${v.route} [${v.viewport}] ${v.id} — ${v.help}`);
  }
  if (serious.length > 0) failed++;
}

console.log(
  noImages
    ? `\n${captured.length} route(s) checked, no images written (--no-images)`
    : `\n${captured.length} screenshot(s) in ${outDir}`,
);
process.exit(failed > 0 ? 1 : 0);
