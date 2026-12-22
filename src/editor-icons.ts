// Build-time only. Keep the icon paths in the editor shell so loading the
// dashboard or editor never has to fetch and execute the Lucide library.
import * as lucide from 'lucide'

const icons = {
  link: lucide.Link2,
  fieldLink: lucide.SquareArrowOutUpRight,
  justify: lucide.AlignJustify,
  dates: lucide.CalendarDays,
  textStyle: lucide.TextCursorInput,
  formatting: lucide.TypeOutline,
  library: lucide.FolderOpen,
  copy: lucide.Copy,
  upload: lucide.Upload,
  review: lucide.FileCheck2,
  volunteer: lucide.HandHeart,
  pencil: lucide.Pencil,
  saved: lucide.HardDrive,
  undo: lucide.Undo2,
  redo: lucide.Redo2,
  eye: lucide.Eye,
  download: lucide.Download,
  content: lucide.PanelsTopLeft,
  design: lucide.Palette,
  font: lucide.Type,
  help: lucide.CircleHelp,
  more: lucide.Ellipsis,
  page: lucide.FileText,
  minus: lucide.Minus,
  plus: lucide.Plus,
  fit: lucide.Maximize,
  enlarge: lucide.ZoomIn,
  pin: lucide.Pin,
  panel: lucide.PanelLeft,
  grip: lucide.GripVertical,
  profile: lucide.UserRound,
  summary: lucide.AlignLeft,
  work: lucide.BriefcaseBusiness,
  school: lucide.GraduationCap,
  skills: lucide.Shapes,
  project: lucide.FolderClosed,
  certificate: lucide.Award,
  language: lucide.Languages,
  custom: lucide.Text,
  lock: lucide.LockKeyhole,
  hidden: lucide.EyeOff,
  tip: lucide.Lightbulb,
  check: lucide.Check,
  x: lucide.X,
  next: lucide.ChevronRight,
  email: lucide.Mail,
  phone: lucide.Phone,
  address: lucide.MapPin,
  website: lucide.Globe,
  up: lucide.ArrowUp,
  down: lucide.ArrowDown,
  delete: lucide.Trash2,
  addPhoto: lucide.ImagePlus,
  photo: lucide.Camera,
  reset: lucide.RotateCcw,
  line: lucide.ListPlus,
  back: lucide.ArrowLeft,
  warning: lucide.TriangleAlert,
  settings: lucide.Settings2,
  print: lucide.Printer,
  fresh: lucide.FilePlus2,
  spinner: lucide.LoaderCircle,
}

export type Icon = keyof typeof icons | 'spark'

export function editorIconSheet() {
  // Only static shapes from the bundled library enter this template.
  const groups = Object.entries(icons).map(([key, nodes]) => {
    const paths = nodes.map(([tag, attrs]) => {
      const properties = Object.entries(attrs)
        .map(([name, value]) => ` ${name}="${value}"`)
        .join('')
      return `<${tag}${properties}/>`
    })
    return `<g id="${key}">${paths.join('')}</g>`
  })
  // The AI mark is shared with home and only used in application controls.
  return `<svg>${groups.join('')}<g id="spark"><image href="/intelligence.svg" width="24" height="24"/></g></svg>`
}
