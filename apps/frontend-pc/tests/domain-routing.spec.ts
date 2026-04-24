import { describe, expect, it } from 'vitest';
import { resolveTargetSite } from '../middleware';

describe('PC 앱 도메인 전환 규칙', () => {
  it('모바일 UA는 모바일 도메인으로 보낸다', () => {
    expect(
      resolveTargetSite({
        host: 'www.example.com',
        userAgent: 'iphone',
        preference: '',
      }),
    ).toBe('mobile');
  });

  it('강제 데스크톱 설정은 UA보다 우선한다', () => {
    expect(
      resolveTargetSite({
        host: 'm.example.com',
        userAgent: 'iphone',
        preference: 'desktop',
      }),
    ).toBe('desktop');
  });

  it('판별 단서가 없으면 현재 PC 호스트를 유지한다', () => {
    expect(
      resolveTargetSite({
        host: 'www.example.com',
        userAgent: '',
        preference: '',
      }),
    ).toBe('desktop');
  });
});
