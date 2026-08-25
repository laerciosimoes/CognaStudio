// NewBookDialog.test.tsx

import { fireEvent, render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'

import NewBookDialog from '../NewBookDialog'

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
    this.open = true
  })

  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.open = false
  })
})

function renderDialog(open = true) {
  const onConfirm = vi.fn()
  const onCancel = vi.fn()

  render(
    <NewBookDialog
      open={open}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />,
  )

  return { onConfirm, onCancel }
}

describe('NewBookDialog', () => {
  it('renders the dialog title and input', () => {
    renderDialog()

    expect(screen.getByText('Book title')).toBeInTheDocument()
    expect(
      screen.getByDisplayValue('Untitled Book'),
    ).toBeInTheDocument()
  })

  it('opens the dialog when open=true', () => {
    renderDialog(true)

    expect(
      HTMLDialogElement.prototype.showModal,
    ).toHaveBeenCalled()
  })

  it('calls onConfirm with the entered title', () => {
    const { onConfirm } = renderDialog()

    const input = screen.getByDisplayValue('Untitled Book')

    fireEvent.change(input, {
      target: { value: 'My Awesome Book' },
    })

    fireEvent.click(
      screen.getByRole('button', { name: /continue/i }),
    )

    expect(onConfirm).toHaveBeenCalledOnce()
    expect(onConfirm).toHaveBeenCalledWith('My Awesome Book')
  })

  it('trims whitespace before confirming', () => {
    const { onConfirm } = renderDialog()

    const input = screen.getByDisplayValue('Untitled Book')

    fireEvent.change(input, {
      target: { value: '   My Book   ' },
    })

    fireEvent.click(
      screen.getByRole('button', { name: /continue/i }),
    )

    expect(onConfirm).toHaveBeenCalledWith('My Book')
  })

  it('disables Continue when the title is empty', () => {
    renderDialog()

    const input = screen.getByDisplayValue('Untitled Book')

    fireEvent.change(input, {
      target: { value: '   ' },
    })

    expect(
      screen.getByRole('button', { name: /continue/i }),
    ).toBeDisabled()
  })

  it('does not submit an empty title', () => {
    const { onConfirm } = renderDialog()

    const input = screen.getByDisplayValue('Untitled Book')

    fireEvent.change(input, {
      target: { value: '' },
    })

    fireEvent.submit(input.closest('form')!)

    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('calls onCancel when Cancel is clicked', () => {
    const { onCancel } = renderDialog()

    fireEvent.click(
      screen.getByRole('button', { name: /cancel/i }),
    )

    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('calls onCancel when the dialog is cancelled', () => {
    const { onCancel } = renderDialog()

    const dialog = document.querySelector('dialog')!

    fireEvent(dialog, new Event('cancel', { bubbles: true, cancelable: true }))

    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('closes the dialog when open changes to false', () => {
    const { rerender } = render(
      <NewBookDialog
        open={true}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    rerender(
      <NewBookDialog
        open={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    )

    expect(
      HTMLDialogElement.prototype.close,
    ).toHaveBeenCalled()
  })
})