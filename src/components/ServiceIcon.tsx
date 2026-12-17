import React from 'react';
import { AppWindow, ArrowLeftRight, BarChart3, Bot, ShieldCheck } from 'lucide-react';
import { SERVICES } from '../data/services';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  migration: ArrowLeftRight,
  reporting: BarChart3,
  agents: Bot,
  applications: AppWindow,
  testing: ShieldCheck,
};

/** Icon for a service, found by its id or by the category name shown on products. */
export const ServiceIcon: React.FC<{ service: string; className?: string }> = ({ service, className }) => {
  const id = SERVICES.find(item => item.id === service || item.name === service)?.id;
  const Icon = (id && ICONS[id]) || BarChart3;
  return <Icon className={className} />;
};
