export type Phase = 'brief' | 'strategy' | 'outline' | 'chapters' | 'publish'

interface StepperProps {
  activePhase: Phase
  strategyUnlocked: boolean
  outlineUnlocked: boolean
  chaptersUnlocked: boolean
  publishUnlocked: boolean
  disabled: boolean
  onPhaseChange: (phase: Phase) => void
}

export default function Stepper({
  activePhase,
  strategyUnlocked,
  outlineUnlocked,
  chaptersUnlocked,
  publishUnlocked,
  disabled,
  onPhaseChange,
}: StepperProps) {
  return (
    <div className="stepper">
      <button
        type="button"
        className={activePhase === 'brief' ? 'active' : ''}
        disabled={disabled}
        onClick={() => onPhaseChange('brief')}
      >
        1 Brief
      </button>
      <button
        type="button"
        className={activePhase === 'strategy' ? 'active' : ''}
        disabled={disabled || !strategyUnlocked}
        onClick={() => onPhaseChange('strategy')}
      >
        2 Strategy
      </button>
      <button
        type="button"
        className={activePhase === 'outline' ? 'active' : ''}
        disabled={disabled || !outlineUnlocked}
        onClick={() => onPhaseChange('outline')}
      >
        3 Outline
      </button>
      <button
        type="button"
        className={activePhase === 'chapters' ? 'active' : ''}
        disabled={disabled || !chaptersUnlocked}
        onClick={() => onPhaseChange('chapters')}
      >
        4 Chapters
      </button>
      <button
        type="button"
        className={activePhase === 'publish' ? 'active' : ''}
        disabled={disabled || !publishUnlocked}
        onClick={() => onPhaseChange('publish')}
      >
        5 Publish
      </button>
    </div>
  )
}
