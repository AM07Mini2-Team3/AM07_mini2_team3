import {
  ArrowRight,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ClipboardList,
  Clock,
  Database,
  FilePen,
  FileText,
  House,
  LogOut,
  Megaphone,
  Menu,
  Monitor,
  Pin,
  Plus,
  Sparkles,
  X,
} from 'lucide-react';

// 화면에서 쓰는 이름 → lucide 아이콘 (아이콘 목록: https://lucide.dev/icons)
const ICONS = {
  home: House,
  sparkle: Sparkles,
  calendar: Calendar,
  desk: Monitor,
  notice: Megaphone,
  check: CircleCheck,
  list: ClipboardList,
  clock: Clock,
  db: Database,
  doc: FileText,
  fileTest: FilePen,
  send: ArrowRight,
  menu: Menu,
  close: X,
  plus: Plus,
  pin: Pin,
  logout: LogOut,
  chevronDown: ChevronDown,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
};

/**
 * 선 아이콘 (색은 부모의 글자색을 따라감, 스크린 리더에서는 숨김)
 * 메뉴처럼 이름을 데이터로 넘길 때 씁니다. 코드에서 바로 쓸 때는 lucide-react를 직접 import해도 됩니다.
 * 사용 예: <Icon name="sparkle" size={16} />
 */
export default function Icon({ name, size = 18, strokeWidth = 1.8, className }) {
  const LucideIcon = ICONS[name];
  if (!LucideIcon) return null;
  return <LucideIcon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" />;
}
