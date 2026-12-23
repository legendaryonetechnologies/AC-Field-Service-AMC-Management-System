import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  inverted?: boolean;
}

export function BrandLogo({ className, size = 'md', showText = false, inverted = false }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocal);

  const dims = size === 'sm' ? 'h-7 w-auto' : size === 'lg' ? 'h-12 w-auto' : 'h-9 w-auto';

  return (
    <div className={cn('inline-flex items-center gap-2.5 min-w-0', className)}>
      <img
        src={src}
        alt="Legendary One Logo"
        onError={() => {
          if (src !== BRAND.logoFallback) setSrc(BRAND.logoFallback);
        }}
        className={cn(dims, 'object-contain shrink-0 rounded-sm bg-white/95 p-0.5')}
        draggable={false}
      />
      {showText && (
        <div className="min-w-0 leading-tight">
          <div className={cn('font-display font-bold tracking-tight truncate', size === 'lg' ? 'text-lg' : 'text-sm', inverted ? 'text-white' : 'text-foreground')}>
            {BRAND.shortName}
          </div>
          <div className={cn('text-[10px] truncate', inverted ? 'text-[#8FAEC2]' : 'text-muted-foreground')}>
            Field Service &amp; AMC
          </div>
        </div>
      )}
    </div>
  );
}
