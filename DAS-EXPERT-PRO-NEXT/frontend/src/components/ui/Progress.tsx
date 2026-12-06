const cn = (...classes: (string | undefined | null | false)[]) => classes.filter(Boolean).join(' ');

interface ProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  value: number;
  className?: string;
}

const Progress = ({ value, className, ...props }: ProgressProps) => {
  return (
    <div
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800',
        className
      )}
      {...props}
    >
      <div
        className="h-full w-full transition-all duration-300 bg-primary-600"
        style={{ transform: `translateX(-(${100 - value}%))` }}
      />
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ transform: `translateX(${value - 50}%)` }}
      >
        <div
          className="h-2 w-2 rounded-full bg-white shadow"
          style={{ opacity: value > 5 ? 1 : 0 }}
        />
      </div>
    </div>
  );
};

export { Progress };