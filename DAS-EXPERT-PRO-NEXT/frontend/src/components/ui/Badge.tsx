const cn = (...classes: (string | undefined | null | false)[]) => classes.filter(Boolean).join(' ');

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'destructive';
}

const Badge = ({
  className,
  variant = 'default',
  ...props
}: BadgeProps) => {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors',
        'border-gray-200 bg-gray-100 text-gray-700 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100',
        variant === 'default' && 'border-transparent bg-primary-600 text-primary-600 hover:bg-primary-700',
        variant === 'secondary' && 'border-transparent bg-gray-100 text-gray-900 hover:bg-gray-100 dark:bg-gray-800 dark:text-gray-100',
        variant === 'outline' && 'border-gray-200 bg-white dark:bg-gray-800 dark:border-gray-600',
        variant === 'destructive' && 'border-transparent bg-red-600 text-red-600 hover:bg-red-700',
        className
      )}
      {...props}
    />
  );
};

export { Badge };