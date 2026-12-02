/**
 * Peacock and name, cut from the client's logo (same lettering and gold). Use on dark backgrounds.
 * Small screens leave out "Since 1972", which is too small to read there.
 */
export function Logo({ small = false }: { small?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5 sm:gap-3">
      <img src="/brand/logo-bird.webp" alt="" className={`w-auto shrink-0 ${small ? "h-10" : "h-12 sm:h-16"}`} />
      <picture className="min-w-0">
        {!small && <source media="(min-width: 640px)" srcSet="/brand/logo-name.webp" />}
        <img
          src="/brand/logo-name-short.webp"
          alt="Sri Meenakshi Silk House, since 1972"
          className={`h-auto w-full ${small ? "max-w-[140px]" : "max-w-[165px] sm:max-w-[190px]"}`}
        />
      </picture>
    </span>
  );
}
