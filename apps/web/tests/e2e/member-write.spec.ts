import { expect, test } from '@playwright/test';

test('verified member can create a post and comment', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  const suffix = Date.now();
  const email = `writer-${suffix}@example.com`;
  const nickname = `writer-${suffix}`;
  const password = 'Password123!';

  await page.goto('/register');
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('닉네임').fill(nickname);
  await page.getByLabel('비밀번호').fill(password);
  await page.getByRole('button', { name: '회원가입' }).click();

  await expect(page).toHaveURL(/\/login\?verifyToken=/);
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(password);
  await page.getByRole('button', { name: '로그인' }).click();

  await expect(page).toHaveURL(/\/verify-email\?token=/);
  await page.getByRole('button', { name: '이메일 인증 완료 처리' }).click();

  await expect(page).toHaveURL('/mypage');
  await expect(page.getByText('활동 중')).toBeVisible();
  const desktopBoardNav = page.getByRole('navigation', { name: '상단 게시판 네비게이션' });
  await expect(desktopBoardNav).toBeVisible();
  await expect(desktopBoardNav.getByRole('link', { name: '전체 게시판' })).toBeVisible();
  await expect(desktopBoardNav.getByRole('link', { name: '통합 검색' })).toBeVisible();
  await expect(desktopBoardNav.getByRole('link', { name: '마이페이지' })).toBeVisible();
  await expect(page.locator('.sidebar-right')).toBeVisible();

  await page.goto('/write/free');
  await page.getByLabel('제목').fill('테스트 글');
  await page.getByRole('textbox', { name: 'Markdown' }).fill('# 테스트 본문');
  await page.getByRole('button', { name: '게시글 작성' }).click();

  await expect(page.getByRole('heading', { name: '테스트 글' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Markdown' }).fill('첫 댓글입니다');
  await page.getByRole('button', { name: '댓글 작성' }).click();

  await expect(page.getByText('댓글이 저장되었습니다. 새로고침하면 반영된 내용을 확인할 수 있습니다.')).toBeVisible();
});

test('verified member sees stacked mobile layout without the right rail', async ({ page }) => {
  const suffix = Date.now();
  const email = `mobile-writer-${suffix}@example.com`;
  const nickname = `mobile-writer-${suffix}`;
  const password = 'Password123!';

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/register');
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('닉네임').fill(nickname);
  await page.getByLabel('비밀번호').fill(password);
  await page.getByRole('button', { name: '회원가입' }).click();

  await expect(page).toHaveURL(/\/login\?verifyToken=/);
  await page.getByLabel('이메일').fill(email);
  await page.getByLabel('비밀번호').fill(password);
  await page.getByRole('button', { name: '로그인' }).click();

  await expect(page).toHaveURL(/\/verify-email\?token=/);
  await page.getByRole('button', { name: '이메일 인증 완료 처리' }).click();

  await expect(page).toHaveURL('/mypage');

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
