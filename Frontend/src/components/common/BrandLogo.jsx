export default function BrandLogo({
  size = 'md',
  theme = 'light',
  showText = true,
  className = '',
  textClassName = '',
}) {
  const sizeMap = {
    sm: { box: 'w-10 h-10', text: 'text-lg' },
    md: { box: 'w-11 h-11', text: 'text-xl' },
    lg: { box: 'w-12 h-12', text: 'text-xl' },
    xl: { box: 'w-14 h-14', text: 'text-3xl' },
  };

  const current = sizeMap[size] || sizeMap.md;
  const isDark = theme === 'dark';

  return (
    <div className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <div
        className={`${current.box} rounded-2xl overflow-hidden flex items-center justify-center shrink-0 ${
          isDark ? 'bg-white shadow-lg shadow-blue-500/20 p-1' : ''
        }`}
      >
        <img
          src="/WorkNest-logo.png"
          alt="WorkNest Logo"
          className="w-full h-full object-contain scale-150"
        />
      </div>
      {showText && (
        <span
          className={`font-extrabold tracking-tight ${current.text} ${
            isDark ? 'text-white' : 'text-slate-900'
          } ${textClassName}`}
        >
          WorkNest
        </span>
      )}
    </div>
  );
}
