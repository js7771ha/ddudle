import { describe, expect, it } from 'vitest';
import { resolveTargetSite } from '../middleware';

describe('모바일 앱 도메인 전환 규칙', () => {
  it('데스크톱 UA는 PC 도메인으로 보낸다', () => {
    expect(
      resolveTargetSite({
        host: 'm.example.com',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        preference: '',
      }),
    ).toBe('desktop');
  });

  it('강제 모바일 설정은 UA보다 우선한다', () => {
    expect(
      resolveTargetSite({
        host: 'www.example.com',
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
        preference: 'mobile',
      }),
    ).toBe('mobile');
  });

  it('판별 단서가 없으면 현재 모바일 호스트를 유지한다', () => {
    expect(
      resolveTargetSite({
        host: 'm.example.com',
        userAgent: '',
        preference: '',
      }),
    ).toBe('mobile');
  });
});
