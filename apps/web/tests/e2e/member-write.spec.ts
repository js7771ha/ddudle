import { expect, test, type Page } from '@playwright/test';

test('verified member can create a post and comment', async ({ page }: { page: Page }) => {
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

  await page.goto('/write/free');
  await page.getByLabel('제목').fill('테스트 글');
  await page.getByRole('textbox', { name: 'Markdown' }).fill('# 테스트 본문');
  await page.getByRole('button', { name: '게시글 작성' }).click();

  await expect(page.getByRole('heading', { name: '테스트 글' })).toBeVisible();
  await page.getByRole('textbox', { name: 'Markdown' }).fill('첫 댓글입니다');
  const commentSubmitButton = page.getByRole('button', { name: '댓글 작성' });
  await commentSubmitButton.focus();
  await commentSubmitButton.press('Enter');

  await expect(page.getByText('댓글이 저장되었습니다. 새로고침하면 반영된 내용을 확인할 수 있습니다.')).toBeVisible();
});
