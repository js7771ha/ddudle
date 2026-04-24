import { expect, test } from '@playwright/test';

test('anonymous user can read board, post, and search pages', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await page.goto('/');
  await expect(page.getByRole('link', { name: '떠들 beta 홈' })).toBeVisible();

  const boardNav = page.getByRole('navigation', { name: '상단 게시판 네비게이션' });
  await expect(boardNav).toBeVisible();
  await expect(boardNav.getByRole('link', { name: '전체 게시판' })).toBeVisible();
  await expect(boardNav.getByRole('link', { name: '통합 검색' })).toBeVisible();
  await expect(boardNav.getByRole('link', { name: '마이페이지' })).toBeVisible();
  await expect(page.locator('.sidebar-right')).toBeVisible();
  const mainBoardLink = page.getByRole('main').getByRole('link', { name: '자유 게시판' });
  await expect(mainBoardLink).toBeVisible();

  await mainBoardLink.click();
  await expect(page.getByRole('heading', { name: '자유 게시판' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'hello title match' })).toBeVisible();

  await page.getByRole('link', { name: 'hello title match' }).click();
  await expect(page.getByRole('heading', { name: 'hello title match' })).toBeVisible();
  await expect(page.getByText('기존 댓글')).toBeVisible();

  await page.goto('/search?q=hello');
  await expect(page.getByRole('heading', { name: '검색' })).toBeVisible();
  await expect(page.getByText('검색 결과 1건')).toBeVisible();
  await expect(page.getByRole('link', { name: 'hello title match' })).toBeVisible();
  await expect(page.getByText('hello-admin')).toBeVisible();
  await expect(page.getByText('hello private board match')).toHaveCount(0);
  await expect(page.getByText('hello inactive board match')).toHaveCount(0);
});

test('anonymous user sees stacked mobile layout without the right rail', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const boardNav = page.getByRole('navigation', { name: '상단 게시판 네비게이션' });
  await expect(boardNav).toBeVisible();
  await expect(page.locator('.sidebar-right')).toBeHidden();
  await expect(boardNav.getByRole('link', { name: '전체 게시판' })).toBeVisible();

  const searchLink = boardNav.getByRole('link', { name: '통합 검색' });
  await searchLink.scrollIntoViewIfNeeded();
  await expect(searchLink).toBeVisible();

  const mypageLink = boardNav.getByRole('link', { name: '마이페이지' });
  await mypageLink.scrollIntoViewIfNeeded();
  await expect(mypageLink).toBeVisible();
});
