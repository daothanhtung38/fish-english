const positions = {
  reader: '0% 0%',
  shocked: '100% 0%',
  tears: '0% 100%',
  graduate: '100% 100%',
} as const

export type FrogPose = keyof typeof positions

export function FrogMascot({ className = '', pose = 'graduate' }: { className?: string; pose?: FrogPose }) {
  return (
    <span
      className={`frog-mascot ${className}`}
      data-pose={pose}
      style={{ backgroundPosition: positions[pose] }}
      aria-hidden="true"
    />
  )
}
