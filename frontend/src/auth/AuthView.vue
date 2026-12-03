<script setup lang="ts">
import { ref } from 'vue'

const mode = ref('login')
const email = ref('')
const password = ref('')
const session = ref('')
const message = ref('')
// Comptes fictifs en mémoire, effacés au rechargement.
const accounts = new Map()

function switchMode(next: 'login' | 'register') {
  mode.value = next
  password.value = ''
  message.value = ''
}

async function submit() {
  const address = email.value.trim().toLowerCase()
  const bytes = new TextEncoder().encode(password.value)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  const fingerprint = Array.from(new Uint8Array(digest)).join('-')
  if (mode.value === 'register') {
    if (accounts.has(address)) {
      message.value = 'Cette adresse est déjà utilisée.'
      return
    }
    accounts.set(address, fingerprint)
    switchMode('login')
    message.value = 'Compte étudiant créé. Tu peux te connecter.'
    return
  }
  if (accounts.get(address) !== fingerprint) {
    message.value = 'Adresse e-mail ou mot de passe incorrect.'
    return
  }
  session.value = address
  password.value = ''
  message.value = ''
}

function logout() {
  session.value = ''
  switchMode('login')
  message.value = 'Tu es déconnecté.'
}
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
