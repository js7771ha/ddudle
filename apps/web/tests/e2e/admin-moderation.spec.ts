import { expect, test } from '@playwright/test';

test(
  'admin with moderation permission can access the moderation console',
  async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('이메일').fill('admin@example.com');
    await page.getByLabel('비밀번호').fill('Password123!');
    await page.getByRole('button', { name: '로그인' }).click();

    await expect(page).toHaveURL('/mypage');

    await page.goto('/admin');
    await expect(page.getByRole('heading', { name: '운영 콘솔' })).toBeVisible();
    const moderationLink = page.getByLabel('운영 메뉴').getByRole('link', { name: '신고 검토' });
    await expect(moderationLink).toBeVisible();

    await moderationLink.click();
    await expect(page.getByRole('heading', { name: '신고 검토' })).toBeVisible();
    await expect(page.getByText('열린 신고를 최근 접수 순으로 확인합니다.')).toBeVisible();
    const firstReportRow = page.getByRole('row').filter({ hasText: 'post-1' });
    await expect(firstReportRow.getByRole('cell', { name: 'POST', exact: true })).toBeVisible();
    await expect(firstReportRow.getByRole('cell', { name: 'post-1', exact: true })).toBeVisible();
    await expect(firstReportRow.getByRole('cell', { name: 'spam', exact: true })).toBeVisible();
  },
);
