type AdSlotProps = {
  enabled: boolean;
  slotId: string;
};

export function AdSlot({ enabled, slotId }: AdSlotProps) {
  if (!enabled) {
    return null;
  }

  return (
    <div className="ad-banner" data-slot-id={slotId}>
      <span>Google AdSense ({slotId})</span>
    </div>
  );
}
