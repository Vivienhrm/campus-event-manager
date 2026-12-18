import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { api, postJson, ApiError } from '../api'

type User = {
  id: number
  email: string
  firstName: string
  lastName: string
  role: 'MEMBER' | 'ORGANIZER' | 'ADMIN' | 'SUPERADMIN'
}

type LoginResponse = {
  accessToken: string
  user: User
}

const tokenKey = 'campus.accessToken'

export const useAuthStore = defineStore('auth', () => {

  // STATE : données partagées
  const user = ref<User | null>(null)
  const token = ref<string | null>(
    sessionStorage.getItem(tokenKey)
  )

  // GETTERS : informations calculées
  const isLoggedIn = computed(() => user.value !== null)

  const canCreateEvent = computed(() =>
    user.value !== null &&
    ['ORGANIZER', 'ADMIN', 'SUPERADMIN'].includes(user.value.role)
  )

  // ACTION : inscription
  async function register(
    firstName: string,
    lastName: string,
    email: string,
    password: string
  ) {
    await api<User>('/auth/register', postJson({
      firstName,
      lastName,
      email,
      password
    }))
  }

  // ACTION : connexion
  async function login(email: string, password: string) {
    const result = await api<LoginResponse>(
      '/auth/login',
      postJson({ email, password })
    )

    sessionStorage.setItem(tokenKey, result.accessToken)

    token.value = result.accessToken
    user.value = result.user
  }

 function clearSession() {
  sessionStorage.removeItem(tokenKey)

  token.value = null
  user.value = null
}

async function logout() {
  try {
    if (token.value) {
      await api<void>('/auth/logout', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token.value}`
        }
      })
    }
  } catch {
    console.warn('Impossible de confirmer la déconnexion côté serveur.')
  } finally {
    clearSession()
  }
}

  // ACTION : restauration de la session
  async function restoreSession() {
    if (!token.value) return

    try {
      user.value = await api<User>('/users/me', {
        headers: {
          Authorization: `Bearer ${token.value}`
        }
      })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
  clearSession()
  return
}

      throw error
    }
  }

  return {
    user,
    token,
    isLoggedIn,
    canCreateEvent,
    register,
    login,
    logout,
    restoreSession
  }
})