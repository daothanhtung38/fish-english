import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi } from 'vitest'
import { AuthPage } from './AuthPages'
const login = vi.fn()
vi.mock('./auth', () => ({ useAuth: () => ({ user: null, loading: false, login, register: vi.fn() }) }))
describe('Luma authentication form', () => {
  it('requires valid inputs before calling the server', async () => {
    render(
      <MemoryRouter>
        <AuthPage mode="login" />
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'broken' } })
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'short' } })
    fireEvent.click(screen.getByRole('button', { name: /^Đăng nhập$/ }))
    expect(await screen.findByText('Địa chỉ email chưa hợp lệ.')).toBeInTheDocument()
    expect(login).not.toHaveBeenCalled()
  })
  it('shows a server error without clearing the email', async () => {
    login.mockRejectedValueOnce(new Error('Email hoặc mật khẩu chưa đúng.'))
    render(
      <MemoryRouter>
        <AuthPage mode="login" />
      </MemoryRouter>,
    )
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'an@example.com' } })
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'wrong-password' } })
    fireEvent.click(screen.getByRole('button', { name: /^Đăng nhập$/ }))
    await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Email hoặc mật khẩu chưa đúng.'))
    expect(screen.getByLabelText('Email')).toHaveValue('an@example.com')
  })
})
