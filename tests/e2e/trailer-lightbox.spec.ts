/**
 * Trailer lightbox E2E tests.
 *
 * Two layers:
 *   - Deterministic UI tests intercept YouTube so the lightbox takes its
 *     offline path. That path is the part of the application that must work
 *     without any third party, and it exposes the real control state machine
 *     (open/close, play/pause -> OFFLINE, sound, fullscreen, Escape, dedupe).
 *   - A real-integration smoke test (tagged @network) allows YouTube and only
 *     asserts that the lightbox opens with the configured source. It is skipped
 *     when the environment has no outbound internet.
 */
import { test, expect, gotoRoute } from './support/fixtures';

const PRODUCTION = '/production/tony';
const YOUTUBE_ID = 'k1MVnzd2aVc';

/** Block every YouTube/Google media host: deterministic offline lightbox. */
async function forceOfflineTrailers(page: import('@playwright/test').Page): Promise<void> {
  await page.route(
    /https?:\/\/(?:[a-z0-9-]+\.)*(?:youtube\.com|youtube-nocookie\.com|ytimg\.com|googlevideo\.com|gstatic\.com|google\.com|doubleclick\.net)\/.*/i,
    (route) => route.abort('internetdisconnected')
  );
}

async function openLightbox(page: import('@playwright/test').Page): Promise<void> {
  const trigger = page.locator('[data-trailer-src]');
  await trigger.scrollIntoViewIfNeeded();
  await trigger.click();
  await expect(page.locator('[data-trailer-lightbox]')).toHaveAttribute(
    'data-trailer-status',
    'open'
  );
}

test.describe('trailer lightbox — deterministic (offline path)', () => {
  test.beforeEach(async ({ page }) => {
    await forceOfflineTrailers(page);
    await gotoRoute(page, PRODUCTION, { gallery: false });
    await expect(page.locator('[data-trailer-lightbox]')).toHaveAttribute(
      'data-trailer-status',
      'not-active'
    );
  });

  test('opens as an accessible dialog with the configured trailer source', async ({
    page,
    catalog,
  }) => {
    const production = catalog.bySlug('tony');
    const trigger = page.locator('[data-trailer-src]');
    await expect(trigger).toHaveAttribute('data-trailer-src', YOUTUBE_ID);
    await expect(trigger).toHaveAttribute('data-trailer-still', production.trailerPosterSrc);
    await expect(trigger).toContainText(catalog.siteConfig.labels.production.watchTrailer);

    await openLightbox(page);

    const lightbox = page.locator('[data-trailer-lightbox]');
    await expect(lightbox).toHaveAttribute('role', 'dialog');
    await expect(lightbox).toHaveAttribute('aria-modal', 'true');
    await expect(lightbox).toHaveAttribute('aria-label', /Trailer/i);

    // Offline fallback explains the missing stream and references the video id.
    await expect(page.locator('.trailer-lightbox__offline-notice')).toContainText(
      'EXTERNAL STREAM UNAVAILABLE OFFLINE'
    );
    await expect(page.locator('.trailer-lightbox__offline-notice')).toContainText(YOUTUBE_ID);
    await expect(page.locator('.trailer-lightbox__offline-notice img')).toHaveAttribute(
      'src',
      production.trailerPosterSrc
    );

    // Production metadata is shown inside the lightbox.
    const meta = (await page.locator('[data-trailer-meta]').innerText()).replace(/\s+/g, ' ');
    for (const name of [...production.directors, ...production.writers, ...production.cast]) {
      expect(meta).toContain(name);
    }

    // Controls reflect the offline state.
    await expect(page.locator('[data-trailer-control="playpause"]')).toHaveText('OFFLINE');
    await expect(page.locator('[data-trailer-control="mute"]')).toHaveText('SOUND');
    await expect(page.locator('[data-trailer-control="fullscreen"]')).toHaveText('MAXIMIZE');
    await expect(page.locator('[data-trailer-time]')).toHaveText('00:00 / 00:00');
    await expect(page.locator('[data-trailer-unmute]')).toHaveText('TAP FOR SOUND');
  });

  test('closes via the CLOSE control and restores page interactivity', async ({ page }) => {
    await openLightbox(page);
    const lightbox = page.locator('[data-trailer-lightbox]');

    await page.locator('[data-trailer-close]').click({ force: true });
    await expect(lightbox).toHaveAttribute('data-trailer-status', 'closed');
    await expect(page.locator('html')).not.toHaveAttribute('data-trailer-open', 'true');
    await expect(page.locator('[data-trailer-frame] iframe')).toHaveCount(0);

    // The page can scroll/interact again (the runtime releases the lock).
    await expect(page.locator('[data-trailer-lightbox]')).not.toBeFocused();
  });

  test('closes with Escape', async ({ page }) => {
    await openLightbox(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('[data-trailer-lightbox]')).toHaveAttribute(
      'data-trailer-status',
      'closed'
    );
  });

  test('play/pause and sound controls are inert-but-stable when offline', async ({
    page,
    runtimeErrors,
  }) => {
    await openLightbox(page);
    const lightbox = page.locator('[data-trailer-lightbox]');
    const playPause = page.locator('[data-trailer-control="playpause"]');
    const mute = page.locator('[data-trailer-control="mute"]');

    // There is no player to drive: the control says so and activating it
    // changes nothing and breaks nothing.
    await expect(playPause).toHaveText('OFFLINE');
    await expect(lightbox).toHaveAttribute('data-trailer-muted', 'false');
    await playPause.click({ force: true });
    await mute.click({ force: true });
    await page.keyboard.press('k');
    await page.keyboard.press('m');

    await expect(playPause).toHaveText('OFFLINE');
    await expect(mute).toHaveText('SOUND');
    await expect(lightbox).toHaveAttribute('data-trailer-muted', 'false');
    await expect(lightbox).toHaveAttribute('data-trailer-status', 'open');
    await expect(page.locator('.trailer-lightbox__offline-notice')).toHaveCount(1);
    expect(runtimeErrors.pageErrors).toEqual([]);

    // The overlay is still fully functional afterwards.
    await page.keyboard.press('Escape');
    await expect(lightbox).toHaveAttribute('data-trailer-status', 'closed');
  });

  test('maximize toggles the fullscreen layout state and restores it', async ({ page }) => {
    await openLightbox(page);
    const lightbox = page.locator('[data-trailer-lightbox]');
    const fullscreen = page.locator('[data-trailer-control="fullscreen"]');

    await expect(lightbox).toHaveAttribute('data-trailer-fullscreen', 'false');
    await expect(fullscreen).toHaveText('MAXIMIZE');

    await fullscreen.click({ force: true });
    await expect(lightbox).toHaveAttribute('data-trailer-fullscreen', 'true');
    await expect(fullscreen).toHaveText('MINIMIZE');

    await fullscreen.click({ force: true });
    await expect(lightbox).toHaveAttribute('data-trailer-fullscreen', 'false');
    await expect(fullscreen).toHaveText('MAXIMIZE');
  });

  test('repeated open/close does not duplicate overlays, listeners or frames', async ({
    page,
    runtimeErrors,
  }) => {
    for (let cycle = 0; cycle < 3; cycle += 1) {
      await openLightbox(page);
      await expect(page.locator('[data-trailer-lightbox]')).toHaveCount(1);
      await expect(page.locator('[data-trailer-frame]')).toHaveCount(1);
      await page.locator('[data-trailer-close]').click({ force: true });
      await expect(page.locator('[data-trailer-lightbox]')).toHaveAttribute(
        'data-trailer-status',
        'closed'
      );
    }

    await openLightbox(page);
    await expect(page.locator('[data-trailer-lightbox]')).toHaveCount(1);
    // Exactly one keyboard/popstate-owned overlay remains after all cycles.
    await expect(page.locator('[role="dialog"]')).toHaveCount(1);
    await expect
      .poll(() =>
        page.evaluate(() => {
          const w = window as unknown as { __a24TrailerPopState?: unknown };
          return typeof w.__a24TrailerPopState;
        })
      )
      .toBe('function');
    expect(runtimeErrors.pageErrors).toEqual([]);
  });

  test('a click on the trigger while the lightbox is closing never creates a second overlay', async ({
    page,
    runtimeErrors,
  }) => {
    await openLightbox(page);
    const lightbox = page.locator('[data-trailer-lightbox]');

    // Close and click the trigger again at once, before the close has finished.
    await page.locator('[data-trailer-close]').click({ force: true });
    await page.locator('[data-trailer-src]').click({ force: true });

    // The in-flight close wins and the state machine ends in a clean state…
    await expect(lightbox).toHaveAttribute('data-trailer-status', 'closed');
    await expect(lightbox).toHaveCount(1);
    await expect(page.locator('[data-trailer-frame]')).toHaveCount(1);
    await expect(page.locator('.trailer-lightbox__offline-notice')).toHaveCount(0);

    // …from which the trigger works normally again.
    await openLightbox(page);
    await expect(lightbox).toHaveCount(1);
    await expect(page.locator('[role="dialog"]')).toHaveCount(1);
    await expect(lightbox).toHaveAttribute('aria-modal', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-trailer-open', 'true');
    await page.keyboard.press('Escape');
    await expect(lightbox).toHaveAttribute('data-trailer-status', 'closed');
    expect(runtimeErrors.pageErrors).toEqual([]);
  });

  test('KNOWN GAP: the offline notice is shown on the first open only', async ({ page }) => {
    // Documented in docs/TESTING_AUDIT.md. When YouTube cannot be reached the
    // first open explains why ("EXTERNAL STREAM UNAVAILABLE OFFLINE"). A second
    // open in the same page load shows an empty player instead, because the
    // runtime waits for a YouTube script that already failed to load. This
    // test pins the behaviour so that a fix (or a change) is noticed; when the
    // runtime is fixed, replace the last block with `toHaveCount(1)`.
    const notice = page.locator('.trailer-lightbox__offline-notice');
    const lightbox = page.locator('[data-trailer-lightbox]');
    const playPause = page.locator('[data-trailer-control="playpause"]');

    await openLightbox(page);
    await expect(notice).toHaveCount(1);
    await expect(notice).toContainText('EXTERNAL STREAM UNAVAILABLE OFFLINE');
    await expect(playPause).toHaveText('OFFLINE');
    await page.keyboard.press('Escape');
    await expect(lightbox).toHaveAttribute('data-trailer-status', 'closed');
    await expect(notice).toHaveCount(0);

    await openLightbox(page);
    await expect(page.locator('[data-trailer-frame] iframe')).toHaveCount(1);
    // Negative assertion: give the notice the time it needed the first time.
    await page.waitForTimeout(5_000);
    await expect(notice).toHaveCount(0);
    await expect(playPause).not.toHaveText('OFFLINE');
  });
});

test.describe('trailer lightbox — real integration (@network)', () => {
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'Chromium-only real-network smoke test'
  );

  test('opens against the real YouTube embed when network is available', async ({
    page,
    runtimeErrors,
  }) => {
    test.setTimeout(120_000);
    let reachable = true;
    try {
      const probe = await page.request.get('https://www.youtube.com/generate_204', {
        timeout: 30_000,
      });
      reachable = probe.status() < 500;
    } catch {
      reachable = false;
    }
    test.skip(!reachable, 'outbound internet to YouTube is not available in this environment');

    await gotoRoute(page, PRODUCTION, { gallery: false });
    await openLightbox(page);
    await expect(page.locator('[data-trailer-lightbox]')).toHaveAttribute(
      'data-trailer-status',
      'open'
    );
    // Depending on cookies/consent the iframe either loads or the app falls
    // back to its offline notice. Both are legitimate; the contract is that
    // the configured video id is used and the overlay stays single.
    await expect
      .poll(
        async () => {
          const frameSrc = await page
            .locator('iframe')
            .first()
            .getAttribute('src')
            .catch(() => null);
          const offline = await page
            .locator('.trailer-lightbox__offline-notice')
            .count()
            .catch(() => 0);
          return Boolean((frameSrc && frameSrc.includes(YOUTUBE_ID)) || offline > 0);
        },
        { timeout: 30_000, message: 'lightbox should use the configured YouTube id or offline fallback' }
      )
      .toBe(true);
    await expect(page.locator('[data-trailer-lightbox]')).toHaveCount(1);
    expect(runtimeErrors.pageErrors).toEqual([]);
  });
});