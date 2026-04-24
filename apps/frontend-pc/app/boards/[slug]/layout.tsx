import type { ReactNode } from 'react';

export default function BoardRouteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <style>{`
        #global-top-leaderboard-shell {
          display: none;
        }
      `}</style>
      {children}
    </>
  );
}
