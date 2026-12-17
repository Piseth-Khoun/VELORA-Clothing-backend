export type UserRole = 'customer' | 'admin'
export type AuthUser = { id: string; email: string; role: UserRole }

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser
    }
  }
}
