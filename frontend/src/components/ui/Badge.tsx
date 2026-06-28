import React from 'react';
import { LucideIcon } from 'lucide-react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'outline' | 'slate';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  icon?: LucideIcon;
}

const Badge: React.FC<BadgeProps> = ({ children, variant = 'slate', size = 'sm', className = '', icon: Icon }) => {
  const baseStyles = 'inline-flex items-center rounded-full font-semibold uppercase tracking-wider transition-colors';
  
  const variants = {
    primary: 'bg-[#714B67]/10 text-[#714B67] border border-[#714B67]/20',
    secondary: 'bg-[#00A09D]/10 text-[#00A09D] border border-[#00A09D]/20',
    success: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    warning: 'bg-amber-50 text-amber-700 border border-amber-200',
    danger: 'bg-rose-50 text-rose-700 border border-rose-200',
    info: 'bg-blue-50 text-blue-700 border border-blue-200',
    slate: 'bg-slate-100 text-slate-700 border border-slate-200',
    outline: 'bg-transparent border border-slate-300 text-slate-600',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-[10px]',
    md: 'px-2.5 py-0.5 text-[11px]',
    lg: 'px-3 py-1 text-xs',
  };

  return (
    <span className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}>
      {Icon && <Icon className="w-3 h-3 mr-1" />}
      {children}
    </span>
  );
};

export default Badge;
