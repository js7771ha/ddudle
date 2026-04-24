export const AD_SLOTS = {
  pc: {
    homeTop: 'pc-home-top',
    sidebarLeft: 'pc-sidebar-left',
    sidebarPrimary: 'pc-sidebar-primary',
    sidebarSticky: 'pc-sidebar-sticky',
    postTop: 'pc-post-top',
    postInline: 'pc-post-inline',
    postBottom: 'pc-post-bottom',
  },
  mobile: {
    listInline: 'mobile-list-inline',
    postTop: 'mobile-post-top',
    postBottom: 'mobile-post-bottom',
  },
} as const;

export type PcAdSlot = keyof typeof AD_SLOTS.pc;
export type MobileAdSlot = keyof typeof AD_SLOTS.mobile;

export type PcAdSlotId = (typeof AD_SLOTS.pc)[PcAdSlot];
export type MobileAdSlotId = (typeof AD_SLOTS.mobile)[MobileAdSlot];
