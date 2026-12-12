import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://127.0.0.1:5173';
const OUT_DIR = path.resolve(process.cwd(), '..', 'docs', 'screenshots');

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();

  try {
    // 1. Desktop Guest Flow: Home, Explorer, Event Details
    const guestContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await guestContext.newPage();

    await page.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(OUT_DIR, '01-home-hero.png'), fullPage: false });

    await page.goto(`${BASE_URL}/events`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT_DIR, '02-events-explorer.png'), fullPage: false });

    await page.getByRole('link', { name: /view details/i }).first().click();
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(OUT_DIR, '03-event-details.png'), fullPage: false });

    // 2. Registration Flow & Email Verification Notice + Verify Email Screen
    await page.goto(`${BASE_URL}/register`, { waitUntil: 'networkidle' });
    await page.getByLabel(/full name/i).fill('Neha Kulkarni');
    await page.getByLabel(/email address/i).fill(`preview-${Date.now()}@vybe.test`);
    await page.getByLabel(/^password$/i).fill('VybeUser2026!');
    await page.getByLabel(/^confirm password$/i).fill('VybeUser2026!');
    await page.getByRole('button', { name: /create account/i }).click();
    await page.waitForSelector('text=You\'re almost there');
    await page.waitForTimeout(400);
    await page.screenshot({
      path: path.join(OUT_DIR, '12-registration-verify-notice.png'),
      fullPage: false,
    });

    await page.goto(`${BASE_URL}/verify-email?token=sample-invalid-link-for-ui`, {
      waitUntil: 'networkidle',
    });
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT_DIR, '11-verify-email.png'), fullPage: false });
    await guestContext.close();

    // 3. Verified User: My Bookings
    const userContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const userPage = await userContext.newPage();
    await userPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await userPage.getByLabel(/email address/i).fill('user@vybe.com');
    await userPage.getByLabel(/^password$/i).fill('VybeUser2026!');
    await userPage.getByRole('main').getByRole('button', { name: /sign in/i }).click();
    await userPage.waitForURL(/\/events/);

    await userPage.goto(`${BASE_URL}/bookings`, { waitUntil: 'networkidle' });
    await userPage.waitForTimeout(500);
    await userPage.screenshot({ path: path.join(OUT_DIR, '04-my-bookings.png'), fullPage: false });
    await userContext.close();

    // 4. Admin Control Center Modules
    const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const adminPage = await adminContext.newPage();
    await adminPage.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await adminPage.getByLabel(/email address/i).fill('admin@vybe.com');
    await adminPage.getByLabel(/^password$/i).fill('VybeAdmin2026!');
    await adminPage.getByRole('main').getByRole('button', { name: /sign in/i }).click();
    await adminPage.waitForURL(/\/admin\/control-center/);
    await adminPage.waitForLoadState('networkidle');
    await adminPage.waitForTimeout(600);
    await adminPage.screenshot({
      path: path.join(OUT_DIR, '05-admin-dashboard.png'),
      fullPage: false,
    });

    await adminPage.getByRole('button', { name: /User Management/i }).click();
    await adminPage.waitForTimeout(500);
    await adminPage.screenshot({ path: path.join(OUT_DIR, '07-admin-users.png'), fullPage: false });

    await adminPage.getByRole('button', { name: /Event Management/i }).click();
    await adminPage.waitForTimeout(500);
    await adminPage.screenshot({ path: path.join(OUT_DIR, '08-admin-events.png'), fullPage: false });

    await adminPage.getByRole('button', { name: /Booking Management/i }).click();
    await adminPage.waitForTimeout(500);
    await adminPage.screenshot({
      path: path.join(OUT_DIR, '09-admin-bookings.png'),
      fullPage: false,
    });

    await adminPage.getByRole('button', { name: /Revenue & Analytics/i }).click();
    await adminPage.waitForTimeout(500);
    await adminPage.screenshot({
      path: path.join(OUT_DIR, '10-admin-analytics.png'),
      fullPage: false,
    });
    await adminContext.close();

    // 5. Mobile Home
    const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mobilePage = await mobileContext.newPage();
    await mobilePage.goto(`${BASE_URL}/`, { waitUntil: 'networkidle' });
    await mobilePage.waitForTimeout(500);
    await mobilePage.screenshot({
      path: path.join(OUT_DIR, '06-mobile-home.png'),
      fullPage: false,
    });
    await mobileContext.close();

    console.info(`Captured screenshots into ${OUT_DIR}`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
