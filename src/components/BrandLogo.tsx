import type { HTMLAttributes } from 'react';

/** Signature de marque Fika — lettrage Lobster expressif et point terre cuite partagés sur tout le site. */
export function BrandLogo({ className = '', ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      role="img"
      aria-label="Fika"
      className={`inline-flex items-baseline font-signature font-normal tracking-[-0.045em] leading-none text-brand-text ${className}`}
      {...props}
    >
      <span>Fika</span><span className="ml-[-0.045em] text-brand-accent">.</span>
    </span>
  );
}
