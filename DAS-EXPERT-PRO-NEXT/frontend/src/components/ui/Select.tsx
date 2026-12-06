import { ReactNode } from 'react';

const cn = (...classes: (string | undefined | null | false)[]) => classes.filter(Boolean).join(' ');

interface SelectProps {
  value: string;
  onValueChange: (value: string) => void;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
}

const Select = ({ value, onValueChange, children, disabled, className }: SelectProps) => {
  return (
    <select
      className={cn(
        'flex h-10 w-full rounded-lg border border-gray-300 dark:border-gray-600',
        'bg-white dark:bg-gray-800 px-3 py-2 text-sm',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      value={value}
      onChange={(e) => onValueChange(e.target.value)}
      disabled={disabled}
    >
      {children}
    </select>
  );
};

interface SelectTriggerProps {
  children: ReactNode;
  className?: string;
}

const SelectTrigger = ({ children, className }: SelectTriggerProps) => {
  return <div className={cn('flex items-center justify-between rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2', className)}>{children}</div>;
};

interface SelectValueProps {
  placeholder?: string;
}

const SelectValue = ({ placeholder }: SelectValueProps) => {
  return <span>{placeholder}</span>;
};

interface SelectContentProps {
  children: ReactNode;
  className?: string;
}

const SelectContent = ({ children, className }: SelectContentProps) => {
  return <div className={cn('absolute z-50 w-[--radix-select-trigger-width] bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg', className)}>{children}</div>;
};

interface SelectItemProps {
  children: ReactNode;
  value: string;
  disabled?: boolean;
  onSelect?: () => void;
}

const SelectItem = ({ children, value, disabled, onSelect }: SelectItemProps) => {
  return (
    <option
      value={value}
      disabled={disabled}
      onClick={onSelect}
    >
      {children}
    </option>
  );
};

export { Select, SelectTrigger, SelectValue, SelectContent, SelectItem };