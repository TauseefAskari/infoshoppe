/** Marks demo content so it is never mistaken for verified business data. */
export default function SampleBadge({ children = 'Sample data', tone = 'light', className = '' }) {
  const tones = {
    light: 'bg-ink/[0.06] text-ink/75',
    onDark: 'bg-white/15 text-white',
  };
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]} ${className}`}>
      {children}
    </span>
  );
}
