import {
  BookOpen, FileText, Book, NotebookPen, ClipboardList, Files, Folder, FolderOpen, Library, Bookmark, GraduationCap, School, Newspaper, FileQuestionMark, Languages, Presentation, ListTree, NotepadText, ScrollText, BookMarked,
  Zap, Rocket, Lightbulb, Flag, Compass, Map, Route, Navigation, Play, CirclePlay, MousePointerClick, Footprints, Signpost, Target, Milestone, BadgeCheck, CircleHelp, Info, Star, Sparkles,
  Cpu, Microchip, CircuitBoard, Bot, Monitor, Laptop, Smartphone, Tablet, Watch, Printer, HardDrive, MemoryStick, Keyboard, Mouse, Gamepad2, Joystick, BatteryCharging, Plug, Usb, Cable,
  Wifi, Bluetooth, Radio, Antenna, EthernetPort, Network, Globe, Router, Server, Cloud, CloudUpload, CloudDownload, Link, Unplug, Send, Mail, MessageSquare, Rss, Satellite, Signal,
  Code, Terminal, Braces, FileCode, SquareTerminal, Settings, SlidersHorizontal, Wrench, Hammer, Drill, Bug, GitBranch, GitMerge, GitCommitHorizontal, Binary, Regex, Webhook, Package, Blocks, Brackets,
  Camera, Aperture, Eye, ScanLine, ScanFace, ScanEye, QrCode, Barcode, Focus, Image, Images, Video, Film, Mic, Headphones, Speaker, Volume2, Music, Palette, Paintbrush,
  Brain, BrainCircuit, Database, Table, ChartColumn, ChartLine, ChartPie, Activity, Sigma, Calculator, Workflow, Layers, Boxes, Shapes, Puzzle, Atom, FlaskConical, Microscope, Telescope, Gauge,
  Download, Upload, RefreshCw, Repeat, History, Clock, Timer, Calendar, Search, Filter, Pencil, Save, Copy, Share2, ExternalLink, ArrowRight, Move, RotateCw, Power, Check,
  Shield, ShieldCheck, Lock, LockOpen, KeyRound, Fingerprint, EyeOff, TriangleAlert, CircleAlert, Bell, Megaphone, LifeBuoy, Heart, User, Users, Contact, Award, Trophy, Tag, Tags,
  House, Building, Factory, Car, Bus, Bike, Plane, TrainFront, Ship, MapPin, TrafficCone, Sun, Moon, Thermometer, Droplets, Wind, Leaf, Box, Ruler, Magnet,
} from '@lucide/vue'

// 显式导入所选图标，避免将整套组件打包到阅读页。
export const chapterIcons = {
  BookOpen, FileText, Book, NotebookPen, ClipboardList, Files, Folder, FolderOpen, Library, Bookmark, GraduationCap, School, Newspaper, FileQuestionMark, Languages, Presentation, ListTree, NotepadText, ScrollText, BookMarked,
  Zap, Rocket, Lightbulb, Flag, Compass, Map, Route, Navigation, Play, CirclePlay, MousePointerClick, Footprints, Signpost, Target, Milestone, BadgeCheck, CircleHelp, Info, Star, Sparkles,
  Cpu, Microchip, CircuitBoard, Bot, Monitor, Laptop, Smartphone, Tablet, Watch, Printer, HardDrive, MemoryStick, Keyboard, Mouse, Gamepad2, Joystick, BatteryCharging, Plug, Usb, Cable,
  Wifi, Bluetooth, Radio, Antenna, EthernetPort, Network, Globe, Router, Server, Cloud, CloudUpload, CloudDownload, Link, Unplug, Send, Mail, MessageSquare, Rss, Satellite, Signal,
  Code, Terminal, Braces, FileCode, SquareTerminal, Settings, SlidersHorizontal, Wrench, Hammer, Drill, Bug, GitBranch, GitMerge, GitCommitHorizontal, Binary, Regex, Webhook, Package, Blocks, Brackets,
  Camera, Aperture, Eye, ScanLine, ScanFace, ScanEye, QrCode, Barcode, Focus, Image, Images, Video, Film, Mic, Headphones, Speaker, Volume2, Music, Palette, Paintbrush,
  Brain, BrainCircuit, Database, Table, ChartColumn, ChartLine, ChartPie, Activity, Sigma, Calculator, Workflow, Layers, Boxes, Shapes, Puzzle, Atom, FlaskConical, Microscope, Telescope, Gauge,
  Download, Upload, RefreshCw, Repeat, History, Clock, Timer, Calendar, Search, Filter, Pencil, Save, Copy, Share2, ExternalLink, ArrowRight, Move, RotateCw, Power, Check,
  Shield, ShieldCheck, Lock, LockOpen, KeyRound, Fingerprint, EyeOff, TriangleAlert, CircleAlert, Bell, Megaphone, LifeBuoy, Heart, User, Users, Contact, Award, Trophy, Tag, Tags,
  House, Building, Factory, Car, Bus, Bike, Plane, TrainFront, Ship, MapPin, TrafficCone, Sun, Moon, Thermometer, Droplets, Wind, Leaf, Box, Ruler, Magnet,
}
const articles = { introduction: 'BookOpen', 'quick-start': 'Zap', controls: 'SlidersHorizontal', firmware: 'Download' }
const folders = {
  '通信协议': 'Cable', 'Communication Protocol': 'Cable',
  'AI 功能': 'Cpu', 'AI Function': 'Cpu',
  '设备接入': 'Blocks', 'Supported Devices': 'Blocks'
}

export function defaultIcon(node) {
  if (node.kind === 'folder' || node.children) {
    for (const name of [node.label, node.zh, node.en]) {
      if (Object.hasOwn(folders, name)) return folders[name]
    }
    return 'BookOpen'
  }
  return Object.hasOwn(articles, node.id) ? articles[node.id] : 'FileText'
}

export function chapterIcon(node) {
  return chapterIcons[Object.hasOwn(chapterIcons, node.icon) ? node.icon : defaultIcon(node)]
}
