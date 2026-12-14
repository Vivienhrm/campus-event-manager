<script setup lang="ts">
import { onMounted, ref } from 'vue'

type Mode = 'login' | 'register'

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

const mode = ref<Mode>('login')
const email = ref('')
const password = ref('')
const firstName = ref('')
const lastName = ref('')
const message = ref('')
const session = ref<User | null>(null)
const busy = ref(false)

const apiBase = import.meta.env.VITE_API_BASE_URL || '/api'
const tokenKey = 'campus.accessToken'

function switchMode(next: Mode) {
  mode.value = next
  password.value = ''
  message.value = ''
}

function logout() {
  sessionStorage.removeItem(tokenKey)
  session.value = null
  switchMode('login')
}

async function api<T>(path: string, options: RequestInit): Promise<T> {
  const response = await fetch(`${apiBase}${path}`, options)

  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error("L’API n’a pas renvoyé de JSON. Vérifie l’adresse du backend.")
  }

  const data = await response.json()

  if (!response.ok) {
    if (response.status === 401) logout()
    const detail = Array.isArray(data.message) ? data.message.join(' · ') : data.message
    throw new Error(detail || `Erreur HTTP ${response.status}`)
  }

  return data as T
}

function postJson(body: object): RequestInit {
  return {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

async function submit() {
  if (busy.value) return

  busy.value = true
  message.value = ''

  try {

    if (mode.value === 'login') {
  const result = await api<LoginResponse>(
    '/auth/login',
    postJson({
      email: email.value.trim(),
      password: password.value,
    })
  )

  sessionStorage.setItem(tokenKey, result.accessToken)
  session.value = result.user
  password.value = ''

  return
}
    await api<User>('/auth/register', postJson({
      firstName: firstName.value.trim(),
      lastName: lastName.value.trim(),
      email: email.value.trim(),
      password: password.value,
    }))

    switchMode('login')
    message.value = 'Ton compte a bien été créé.'
  } catch (error) {
    if (error instanceof Error && error.message === 'Email already in use') {
      message.value = 'Cette adresse e-mail est déjà utilisée.'
    } else {
      message.value = error instanceof Error ? error.message : 'Inscription impossible.'
    }
  } finally {
    busy.value = false
  }
}

onMounted(async () => {
  const token = sessionStorage.getItem(tokenKey)
  if (!token) return

  busy.value = true
  try {
    session.value = await api<User>('/users/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
  } catch (error) {
    message.value = error instanceof Error ? error.message : 'Profil indisponible.'
  } finally {
    busy.value = false
  }
})
</script>

<template>
  <header>Campus Event Manager</header>
  <main>
    <template v-if="session">
      <h1>Mon compte</h1>
      <p>{{ session }}</p><p>Rôle · Étudiant</p>
      <button class="primary" @click="logout">Se déconnecter</button>
    </template>
    <template v-else>
      <h1>{{ mode === 'login' ? 'Connexion' : 'Créer un compte' }}</h1>
      <form @submit.prevent="submit">
        <template v-if="mode === 'register'">
  <label for="firstName">Prénom</label>
  <input id="firstName" v-model="firstName" autocomplete="given-name" required />

  <label for="lastName">Nom</label>
  <input id="lastName" v-model="lastName" autocomplete="family-name" required />
</template>
        <label for="email">Adresse e-mail</label>
        <input id="email" v-model="email" type="email" autocomplete="email" required>
        <label for="password">Mot de passe</label>
        <input id="password" v-model="password" type="password" required
          :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
          :minlength="mode === 'register' ? 8 : undefined">
        <small v-if="mode === 'register'">8 caractères minimum</small>
        <button class="primary">{{ mode === 'login' ? 'Se connecter' : 'Créer mon compte' }}</button>
      </form>
      <button class="link" @click="switchMode(mode === 'login' ? 'register' : 'login')">
        {{ mode === 'login' ? 'Créer un compte' : 'Déjà inscrit ? Se connecter' }}
      </button>
    </template>
    <p class="notice" role="status">{{ message }}</p>
  </main>
</template>
<style src="./style.css"></style>
