import {
  Bell,
  BookOpen,
  CalendarDays,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Crown,
  Folder,
  Home,
  Megaphone,
  Menu,
  Music,
  Pencil,
  Plus,
  Receipt,
  Scale,
  Search,
  SendHorizontal,
  Sheet,
  Star,
  Trash2,
  Trophy,
  User,
  Users,
  Wallet,
} from 'lucide-react'

// Eén plek voor alle iconen (adapter). Schermen gebruiken <Icoon naam="plus" />, nooit rechtstreeks lucide-react.
// Zo wissel je een icoon of zijn standaardmaat op één plek, voor de hele app.
const SET = {
  'bell': Bell,
  'book-open': BookOpen,
  'calendar-days': CalendarDays,
  'check': Check,
  'check-square': CheckSquare,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'crown': Crown,
  'folder': Folder,
  'home': Home,
  'megaphone': Megaphone,
  'menu': Menu,
  'music': Music,
  'pencil': Pencil,
  'plus': Plus,
  'receipt': Receipt,
  'scale': Scale,
  'search': Search,
  'send-horizontal': SendHorizontal,
  'sheet': Sheet,
  'star': Star,
  'trash-2': Trash2,
  'trophy': Trophy,
  'user': User,
  'users': Users,
  'wallet': Wallet,
}

export function Icoon({ naam, size = 16, ...p }) {
  const C = SET[naam]
  if (!C) return null
  return <C size={size} aria-hidden="true" {...p} />
}
