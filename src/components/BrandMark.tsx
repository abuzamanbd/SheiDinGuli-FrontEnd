/** The মুক্ত অক্ষর mark (pen, rising sun, birds). Decorative: the name is always written next to it. */
export function BrandMark({ className, height = 46 }: { className?: string; height?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src="/brand/mukto-akkhor-mark.png" srcSet="/brand/mukto-akkhor-mark.png 1x, /brand/mukto-akkhor-mark@2x.png 2x" alt="" aria-hidden="true" height={height} style={{ height, width: 'auto' }} />
  );
}
