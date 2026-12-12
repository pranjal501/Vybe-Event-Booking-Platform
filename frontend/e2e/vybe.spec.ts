import { expect, test } from '@playwright/test';

test.describe('VYBE End-to-End Platform Flows', () => {
  const uniqueEmail = `e2e-${Date.now()}@vybe.test`;
  const testPassword = 'VybeUser2026!';

  test('registration logs user in immediately without email verification and displays INR prices', async ({
    page,
  }) => {
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Ananya Sharma');
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password$/i).fill(testPassword);
    await page.getByLabel(/^confirm password$/i).fill(testPassword);
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/events/);
    await expect(page.getByText(/discover upcoming experiences/i)).toBeVisible();
    await expect(page.locator('text=/₹[0-9,]+/').first()).toBeVisible();
  });

  test('consumer journey: login, browse, search, book in INR, view bookings, and cancel', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /your next unforgettable experience starts here/i }),
    ).toBeVisible();

    await page.goto('/login');
    await page.getByLabel(/email address/i).fill('user@vybe.com');
    await page.getByLabel(/^password$/i).fill('VybeUser2026!');
    await page.getByRole('main').getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/events/);

    // Search Events
    await expect(page.getByText(/discover upcoming experiences/i)).toBeVisible();
    const searchInput = page.getByLabel(/filter by event name/i);
    await searchInput.fill('Nocturne');
    await expect(
      page.getByRole('heading', { name: /Nocturne Spatial Audio Live/i }),
    ).toBeVisible();

    // Open Event Details & Book 2 Tickets in INR
    await page.getByRole('link', { name: /view details/i }).first().click();
    await expect(page).toHaveURL(/\/events\/.+/);
    await expect(page.locator('text=/₹1,499/').first()).toBeVisible();

    const seatsBadgeBefore = await page.locator('text=/\\d+ \\/ \\d+/').first().textContent();
    const initialAvailable = parseInt((seatsBadgeBefore || '0').split('/')[0].trim(), 10);

    await page.getByRole('button', { name: /increase ticket quantity/i }).click();
    await expect(page.locator('text=/₹2,998/').first()).toBeVisible();
    await page.getByRole('button', { name: /book 2 tickets/i }).click();

    await expect(page.getByText(/booking confirmed!/i)).toBeVisible();
    const seatsBadgeAfter = await page.locator('text=/\\d+ \\/ \\d+/').first().textContent();
    const afterAvailable = parseInt((seatsBadgeAfter || '0').split('/')[0].trim(), 10);
    expect(afterAvailable).toBe(initialAvailable - 2);

    // View My Bookings & Cancel Booking
    await page.getByRole('link', { name: /view my bookings/i }).click();
    await expect(page).toHaveURL(/\/bookings/);
    await expect(
      page.getByRole('heading', { name: /Nocturne Spatial Audio Live/i }).first(),
    ).toBeVisible();
    await expect(page.getByText('CONFIRMED').first()).toBeVisible();

    await page.getByRole('button', { name: /cancel booking/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /confirm cancellation/i }).click();

    await expect(page.getByText('CANCELLED').first()).toBeVisible();
  });

  test('admin control center: all 9 modules, event CRUD in INR, and add seats', async ({
    page,
  }) => {
    const suffix = Date.now().toString().slice(-5);
    const code = `VYBE-E2E-${suffix}`;
    const eventName = `E2E Neon Quartet ${suffix}`;
    const updatedName = `${eventName} Deluxe`;

    await page.goto('/login');
    await page.getByLabel(/email address/i).fill('admin@vybe.com');
    await page.getByLabel(/^password$/i).fill('VybeAdmin2026!');
    await page.getByRole('main').getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/admin\/control-center/);
    await expect(page.getByText(/VYBE Operations/i)).toBeVisible();

    // Navigate to Event Management & Create Event in INR
    await page.getByRole('button', { name: /Event Management/i }).click();
    await page.getByRole('button', { name: /add event/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByLabel(/event name/i).fill(eventName);
    await page.getByLabel(/unique event code/i).fill(code);
    await page.getByLabel(/^venue$/i).fill('Blue Frog Studio, Pune');
    await page.getByLabel(/price \(inr ₹\)/i).fill('1899');
    await page.getByLabel(/total seats/i).fill('80');
    await page
      .getByLabel(/description/i)
      .fill('An automated end-to-end verified live showcase event in INR.');
    await page.getByRole('button', { name: /create event/i }).click();

    await expect(page.getByText(eventName, { exact: true })).toBeVisible();
    await expect(page.locator('tr', { hasText: eventName })).toContainText('₹1,899');

    // Update Event
    await page.getByRole('button', { name: `Edit ${eventName}` }).click();
    await page.getByLabel(/event name/i).fill(updatedName);
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByText(updatedName, { exact: true })).toBeVisible();

    // Add Seats
    const row = page.locator('tr', { hasText: updatedName });
    await row.getByRole('button', { name: /\+ seats/i }).click();
    await page.getByLabel(/additional seats/i).fill('20');
    await page.getByRole('button', { name: /^add seats$/i }).click();
    await expect(row).toContainText('100 / 100');

    // Visit other Control Center Modules (all 9 modules)
    await page.getByRole('button', { name: /User Management/i }).click();
    await expect(page.getByText('admin@vybe.com')).toBeVisible();

    await page.getByRole('button', { name: /Booking Management/i }).click();
    await expect(page.getByLabel(/Search by booking ID/i)).toBeVisible();

    await page.getByRole('button', { name: /Revenue & Analytics/i }).click();
    await expect(page.getByText(/Financial & Conversion Analytics/i)).toBeVisible();

    await page.getByRole('button', { name: /Database Management/i }).click();
    await expect(page.getByText(/PostgreSQL Database Management/i)).toBeVisible();
    await expect(page.getByText('vybe', { exact: true }).first()).toBeVisible();

    await page.getByRole('button', { name: /API Management/i }).click();
    await expect(page.getByText(/API Registry & Traffic Metrics/i)).toBeVisible();
    await expect(page.getByText('/api/admin/database-health').first()).toBeVisible();

    await page.getByRole('button', { name: /System Monitoring/i }).click();
    await expect(page.getByText(/System Health & Live Activity/i)).toBeVisible();

    await page.getByRole('button', { name: /Audit Logs/i }).click();
    await expect(page.locator('table').getByText('EVENT_CREATED').first()).toBeVisible();
  });

  test('responsive layout renders cleanly on mobile viewport without horizontal overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasOverflow).toBe(false);
  });
});
