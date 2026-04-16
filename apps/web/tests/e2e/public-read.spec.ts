import { expect, test, type Page } from '@playwright/test';

test('anonymous user can read board, post, and search pages', async ({ page }: { page: Page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '떠들' })).toBeVisible();
  await expect(page.getByRole('link', { name: '자유 게시판' })).toBeVisible();

  await page.getByRole('link', { name: '자유 게시판' }).click();
  await expect(page.getByRole('heading', { name: '자유 게시판' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'hello title match' })).toBeVisible();

  await page.getByRole('link', { name: 'hello title match' }).click();
  await expect(page.getByRole('heading', { name: 'hello title match' })).toBeVisible();
  await expect(page.getByText('기존 댓글')).toBeVisible();

  await page.goto('/search?q=hello');
  await expect(page.getByRole('heading', { name: '검색' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'hello title match' })).toBeVisible();
  await expect(page.getByText('hello-admin')).toBeVisible();
});
