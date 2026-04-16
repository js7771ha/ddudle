import { expect, test, type Page } from '@playwright/test';

test(
  'admin with moderation permission can access the moderation console',
  async ({ page }: { page: Page }) => {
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
  await expect(page.getByText('열린 신고 목록 API는 아직 연결되지 않았습니다.')).toBeVisible();
  },
);
