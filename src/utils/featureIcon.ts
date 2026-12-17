import {
  Banknote, BarChart3, Bell, Bot, Boxes, BrainCircuit, Building2, CalendarDays, Camera, ChartLine, CircleCheckBig, Clock3, Cloud, Code2, Database, Eye,
  FileText, Filter, Globe, Handshake, HeartHandshake, KeyRound, Languages, Layers, LayoutDashboard, Link2, ListChecks, LucideIcon, Mail, Map, MessageSquare,
  MousePointerClick, Package, PenLine, PiggyBank, RefreshCw, Scale, Search, Send, ShieldCheck, ShoppingCart, Sparkles, Sun, Target, TrendingUp,
  Truck, UserCheck, Users, Video, Wrench, Zap,
} from 'lucide-react';

/** First match wins, so the more specific words come first. */
const RULES: [RegExp, LucideIcon][] = [
  [/root.?cause|\brca\b|diagnos/i, Search],
  [/medallion|layer/i, Layers],
  [/liveness|spoof|biometric/i, ShieldCheck],
  [/\bdax\b|t-sql|pl\/pgsql|spark|power query|script|\bsql\b/i, Code2],
  [/\bcdc\b|change data|replicat|sync/i, RefreshCw],
  [/governance|audit|compliance|unity catalog/i, ShieldCheck],
  [/multi-agent|agent|natural-language|\bnlq\b/i, Bot],
  [/\bkpi|dashboard|control plane|launcher/i, LayoutDashboard],
  [/integration|itsm|\bwms\b/i, Link2],
  [/drill|record-to-test/i, MousePointerClick],
  [/slicer/i, Filter],
  [/ci\/cd|automation|automated/i, Zap],
  [/geo|geospatial/i, Map],
  [/benchmark|\bvs\b/i, Scale],
  [/glossary|definition/i, FileText],
  [/solar/i, Sun],
  [/truck|deliver|transport|load the/i, Truck],
  [/\bbox|packag|packed|stock/i, Package],
  [/interview|video/i, Video],
  [/photo|camera|face/i, Camera],
  [/map\b|location|district|\bplace\b|countr/i, Map],
  [/password|sign.?in|log.?in|access|who sees/i, KeyRound],
  [/privacy|protect|secur|safe|risk/i, ShieldCheck],
  [/warn|early|alert|unusual|notice/i, Bell],
  [/approv|accept|passed|correct|confirm/i, CircleCheckBig],
  [/word|language|plain|explain/i, Languages],
  [/chat|question|reply|message|talk/i, MessageSquare],
  [/letter|email|remind/i, Mail],
  [/publish|send|share|post/i, Send],
  [/invoice|quotation|pdf|document|paper|report\b|guide|record/i, FileText],
  [/price|cost|pay|salary|income|rate|bill|budget|profit|buy/i, Banknote],
  [/filter|choose your/i, Filter],
  [/busiest|hour|time|wait|fast|quick|delay/i, Clock3],
  [/month|year|date|calendar|schedule/i, CalendarDays],
  [/up to date|refresh|renew|repeat|update/i, RefreshCw],
  [/trend|over time|grow|position|improv/i, TrendingUp],
  [/compare|balance|fair|levels/i, Scale],
  [/search|find|look/i, Search],
  [/click|drag|simple form/i, MousePointerClick],
  [/repair|fix|wrench|stage|progress/i, Wrench],
  [/test|check|step|list/i, ListChecks],
  [/shop|order|sell|product/i, ShoppingCart],
  [/hiring|candidate|employee|visitor|who |people|staff|customer|team/i, Users],
  [/data|table|database|server/i, Database],
  [/building|home|house|factory/i, Building2],
  [/connect|works with|tools|together|one place/i, Link2],
  [/code|formula|script/i, Code2],
  [/chart|score|figure|result/i, BarChart3],
  [/learn|ai|smart/i, BrainCircuit],
  [/web|online|browser|page/i, Globe],
];
const SPARE = [Sparkles, Target, Layers, Eye, ChartLine, Boxes, Zap, PenLine, LayoutDashboard, UserCheck, Handshake, Bot, Cloud, HeartHandshake, PiggyBank];

/** One fitting icon per item, without using the same icon twice in a list. */
export function iconsFor(items: { title: string; text: string }[]): LucideIcon[] {
  const used = new Set<LucideIcon>();
  return items.map(({ title, text }) => {
    const free = (words: string) => RULES.find(([pattern, icon]) => !used.has(icon) && pattern.test(words))?.[1];
    const icon = free(title) ?? free(text) ?? SPARE.find(item => !used.has(item)) ?? Sparkles;
    used.add(icon);
    return icon;
  });
}
