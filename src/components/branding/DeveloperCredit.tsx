import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface DeveloperCreditProps {
  className?: string;
  inverted?: boolean;
}

export function DeveloperCredit({ className, inverted = false }: DeveloperCreditProps) {
  return (
    <div className={cn('text-[11px] leading-snug', inverted ? 'text-[#8FAEC2]' : 'text-muted-foreground', className)}>
      Powered by{' '}
      <a
        href={BRAND.companyUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-semibold underline-offset-2 hover:underline transition-colors',
          inverted ? 'text-[#70DDF2]' : 'text-primary'
        )}
      >
        Legendary One
      </a>
    </div>
  );
}
