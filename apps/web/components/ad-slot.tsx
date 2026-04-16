type AdSlotProps = {
  enabled: boolean;
  slotId: string;
};

export function AdSlot({ enabled, slotId }: AdSlotProps) {
  if (!enabled) {
    return null;
  }

  return <div data-slot-id={slotId}>AdSense Slot: {slotId}</div>;
}
