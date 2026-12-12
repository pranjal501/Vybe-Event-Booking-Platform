import { expect, test } from '@playwright/test';

test.describe('VYBE End-to-End Platform Flows', () => {
  const uniqueEmail = `e2e-${Date.now()}@vybe.test`;
  const testPassword = 'VybeUser2026!';

  test('full consumer journey: register, browse, search, book, view bookings, and cancel', async ({
    page,
  }) => {
    // 1. Landing Page & Hero Search
    await page.goto('/');
    await expect(
      page.getByRole('heading', { name: /your next unforgettable experience starts here/i }),
    ).toBeVisible();

    // 2. Register new account
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Ananya Sharma');
    await page.getByLabel(/email address/i).fill(uniqueEmail);
    await page.getByLabel(/^password$/i).fill(testPassword);
    await page.getByLabel(/^confirm password$/i).fill(testPassword);
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page).toHaveURL(/\/events/);

    // 3. Browse & Search Events
    await expect(page.getByText(/discover upcoming experiences/i)).toBeVisible();
    const searchInput = page.getByLabel(/filter by event name/i);
    await searchInput.fill('Nocturne');
    await expect(page.getByRole('heading', { name: /Nocturne Spatial Audio Live/i })).toBeVisible();

    // 4. Open Event Details & Book 2 Tickets
    await page.getByRole('link', { name: /view details/i }).first().click();
    await expect(page).toHaveURL(/\/events\/.+/);

    const seatsBadgeBefore = await page.locator('text=/\\d+ \\/ \\d+/').first().textContent();
    const initialAvailable = parseInt((seatsBadgeBefore || '0').split('/')[0].trim(), 10);

    await page.getByRole('button', { name: /increase ticket quantity/i }).click();
    await page.getByRole('button', { name: /book 2 tickets/i }).click();

    await expect(page.getByText(/booking confirmed!/i)).toBeVisible();
    const seatsBadgeAfter = await page.locator('text=/\\d+ \\/ \\d+/').first().textContent();
    const afterAvailable = parseInt((seatsBadgeAfter || '0').split('/')[0].trim(), 10);
    expect(afterAvailable).toBe(initialAvailable - 2);

    // 5. View My Bookings & Cancel Booking
    await page.getByRole('link', { name: /view my bookings/i }).click();
    await expect(page).toHaveURL(/\/bookings/);
    await expect(page.getByRole('heading', { name: /Nocturne Spatial Audio Live/i })).toBeVisible();
    await expect(page.getByText('CONFIRMED').first()).toBeVisible();

    await page.getByRole('button', { name: /cancel booking/i }).first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: /confirm cancellation/i }).click();

    await expect(page.getByText('CANCELLED').first()).toBeVisible();
  });

  test('admin flow: login, create event, update event, and add seats', async ({ page }) => {
    const suffix = Date.now().toString().slice(-5);
    const code = `VYBE-E2E-${suffix}`;
    const eventName = `E2E Neon Quartet ${suffix}`;
    const updatedName = `${eventName} Deluxe`;

    await page.goto('/login');
    await page.getByLabel(/email address/i).fill('admin@vybe.com');
    await page.getByLabel(/^password$/i).fill('VybeAdmin2026!');
    await page.getByRole('main').getByRole('button', { name: /sign in/i }).click();

    await expect(page).toHaveURL(/\/admin/);
    await expect(page.getByText(/VYBE Operations & Inventory/i)).toBeVisible();

    // Create Event
    await page.getByRole('button', { name: /add event/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.getByLabel(/event name/i).fill(eventName);
    await page.getByLabel(/unique event code/i).fill(code);
    await page.getByLabel(/^venue$/i).fill('Blue Frog Studio, Pune');
    await page.getByLabel(/price \(usd\)/i).fill('120');
    await page.getByLabel(/total seats/i).fill('80');
    await page
      .getByLabel(/description/i)
      .fill('An automated end-to-end verified live showcase event.');
    await page.getByRole('button', { name: /create event/i }).click();

    await expect(page.getByText(eventName, { exact: true })).toBeVisible();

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
