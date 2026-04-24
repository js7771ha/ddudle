import { AD_SLOTS, type MobileAdSlot as MobileAdSlotKey } from '@ddudle/shared-config/ads';

export function MobileAdSlot({ slot }: { slot: MobileAdSlotKey }) {
  return (
    <div
      data-slot={AD_SLOTS.mobile[slot]}
      style={{
        minHeight: '100px',
        borderRadius: '18px',
        border: '1px solid rgba(148, 163, 184, 0.24)',
        background: 'linear-gradient(135deg, rgba(29, 78, 216, 0.08), rgba(255, 255, 255, 0.98))',
        padding: '16px',
        display: 'grid',
        alignContent: 'center',
        gap: '6px',
        color: '#1f2937',
      }}
    >
      <span style={{ fontSize: '11px', fontWeight: 800, color: '#667085' }}>AD</span>
      <strong style={{ fontSize: '15px' }}>모바일 광고 슬롯</strong>
      <span style={{ fontSize: '13px', color: '#475467' }}>{AD_SLOTS.mobile[slot]}</span>
    </div>
  );
}
