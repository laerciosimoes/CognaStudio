// Stepper.test.tsx

import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import Stepper, { type Phase } from '../Stepper'

interface RenderStepperOptions {
  activePhase?: Phase
  strategyUnlocked?: boolean
  outlineUnlocked?: boolean
  chaptersUnlocked?: boolean
  publishUnlocked?: boolean
  disabled?: boolean
}

function renderStepper({
  activePhase = 'brief',
  strategyUnlocked = true,
  outlineUnlocked = true,
  chaptersUnlocked = true,
  publishUnlocked = true,
  disabled = false,
}: RenderStepperOptions = {}) {
  const onPhaseChange = vi.fn()

  render(
    <Stepper
      activePhase={activePhase}
      strategyUnlocked={strategyUnlocked}
      outlineUnlocked={outlineUnlocked}
      chaptersUnlocked={chaptersUnlocked}
      publishUnlocked={publishUnlocked}
      disabled={disabled}
      onPhaseChange={onPhaseChange}
    />,
  )

  return {
    onPhaseChange,
    briefButton: screen.getByRole('button', { name: '1 Brief' }),
    strategyButton: screen.getByRole('button', { name: '2 Strategy' }),
    outlineButton: screen.getByRole('button', { name: '3 Outline' }),
    chaptersButton: screen.getByRole('button', { name: '4 Chapters' }),
    publishButton: screen.getByRole('button', { name: '5 Publish' }),
  }
}

describe('Stepper', () => {
  it('renders all phases', () => {
    const {
      briefButton,
      strategyButton,
      outlineButton,
      chaptersButton,
      publishButton,
    } = renderStepper()

    expect(briefButton).toBeInTheDocument()
    expect(strategyButton).toBeInTheDocument()
    expect(outlineButton).toBeInTheDocument()
    expect(chaptersButton).toBeInTheDocument()
    expect(publishButton).toBeInTheDocument()
  })

  it('marks the active phase with the active class', () => {
    const { outlineButton, briefButton } = renderStepper({
      activePhase: 'outline',
    })

    expect(outlineButton).toHaveClass('active')
    expect(briefButton).not.toHaveClass('active')
  })

  it('calls onPhaseChange when an unlocked phase is clicked', () => {
    const { strategyButton, onPhaseChange } = renderStepper()

    fireEvent.click(strategyButton)

    expect(onPhaseChange).toHaveBeenCalledOnce()
    expect(onPhaseChange).toHaveBeenCalledWith('strategy')
  })

  it('keeps locked phases disabled', () => {
    const {
      briefButton,
      strategyButton,
      outlineButton,
      chaptersButton,
      publishButton,
    } = renderStepper({
      strategyUnlocked: false,
      outlineUnlocked: false,
      chaptersUnlocked: false,
      publishUnlocked: false,
    })

    expect(briefButton).toBeEnabled()
    expect(strategyButton).toBeDisabled()
    expect(outlineButton).toBeDisabled()
    expect(chaptersButton).toBeDisabled()
    expect(publishButton).toBeDisabled()
  })

  it('does not call onPhaseChange when a locked phase is clicked', () => {
    const { strategyButton, onPhaseChange } = renderStepper({
      strategyUnlocked: false,
    })

    fireEvent.click(strategyButton)

    expect(onPhaseChange).not.toHaveBeenCalled()
  })

  it('disables every phase when the stepper is disabled', () => {
    const {
      briefButton,
      strategyButton,
      outlineButton,
      chaptersButton,
      publishButton,
    } = renderStepper({
      disabled: true,
    })

    expect(briefButton).toBeDisabled()
    expect(strategyButton).toBeDisabled()
    expect(outlineButton).toBeDisabled()
    expect(chaptersButton).toBeDisabled()
    expect(publishButton).toBeDisabled()
  })

  it.each<Phase>(['brief', 'strategy', 'outline', 'chapters', 'publish'])(
    'changes to the %s phase when clicked',
    (phase) => {
      const { onPhaseChange } = renderStepper()

      const labels: Record<Phase, string> = {
        brief: '1 Brief',
        strategy: '2 Strategy',
        outline: '3 Outline',
        chapters: '4 Chapters',
        publish: '5 Publish',
      }

      fireEvent.click(screen.getByRole('button', { name: labels[phase] }))

      expect(onPhaseChange).toHaveBeenCalledWith(phase)
    },
  )
})