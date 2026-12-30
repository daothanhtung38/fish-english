export function FishMascot({ className = '', size = 72 }: { className?: string; size?: number }) {
  return (
    <img
      className={`fish-mascot ${className}`}
      src="/assets/fish-mascot.png"
      width={size}
      height={size}
      alt=""
      aria-hidden="true"
    />
  )
}
