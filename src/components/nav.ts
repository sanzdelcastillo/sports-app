import { CalendarIcon, GearIcon, NewsIcon, TableIcon, TvIcon, UserIcon } from './icons'

/** The sections of the app, in order. Five is as many as a phone's bottom bar can hold, so Settings sits at the top. */
export const SECTIONS = [
  { to: '/', label: 'My Week', icon: CalendarIcon, end: true },
  { to: '/tables', label: 'Tables', icon: TableIcon },
  { to: '/news', label: 'News', icon: NewsIcon },
  { to: '/clubs', label: 'Following', icon: UserIcon },
  { to: '/watch', label: 'Apps', icon: TvIcon },
] as const

export const SETTINGS = { to: '/settings', label: 'Settings', icon: GearIcon } as const
