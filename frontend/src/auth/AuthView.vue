<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { ApiError } from '../api'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const registering = ref(route.query.mode === 'register')
const email = ref('')
const password = ref('')
const firstName = ref('')
const lastName = ref('')
const message = ref('')
const busy = ref(false)

function changeMode(register: boolean) {
  registering.value = register
  password.value = ''
  message.value = ''
  void router.replace({ path: '/auth', query: register ? { mode: 'register' } : {} })
}

async function submit() {
  if (busy.value) return
  busy.value = true
  message.value = ''
  try {
    if (registering.value) {
      await auth.register(firstName.value.trim(), lastName.value.trim(), email.value.trim(), password.value)
      changeMode(false)
      message.value = 'Ton compte a bien été créé.'
    } else {
      await auth.login(email.value.trim(), password.value)
      password.value = ''
      await router.replace('/')
    }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      message.value = 'Adresse e-mail ou mot de passe incorrect.'
    } else if (error instanceof ApiError && error.status === 409) {
      message.value = 'Cette adresse e-mail est déjà utilisée.'
    } else {
      message.value = error instanceof Error ? error.message : 'Serveur indisponible.'
    }
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="auth-page">
    <header>Campus Event Manager</header>
    <main>
      <template v-if="auth.user">
        <h1>Mon compte</h1>
        <p>{{ auth.user.firstName }} {{ auth.user.lastName }}</p>
        <p>{{ auth.user.email }}</p>
        <p>Rôle · {{ auth.user.role }}</p>
        <button class="primary" @click="auth.logout()">Se déconnecter</button>
      </template>
      <template v-else>
        <h1>{{ registering ? 'Créer un compte' : 'Connexion' }}</h1>
        <form @submit.prevent="submit">
          <template v-if="registering">
            <label for="firstName">Prénom</label>
            <input id="firstName" v-model="firstName" autocomplete="given-name" required />
            <label for="lastName">Nom</label>
            <input id="lastName" v-model="lastName" autocomplete="family-name" required />
          </template>
          <label for="email">Adresse e-mail</label>
          <input id="email" v-model="email" type="email" autocomplete="email" required />
          <label for="password">Mot de passe</label>
          <input id="password" v-model="password" type="password" required
            :autocomplete="registering ? 'new-password' : 'current-password'"
            :minlength="registering ? 8 : undefined" />
          <small v-if="registering">8 caractères minimum</small>
          <button class="primary" :disabled="busy">{{ registering ? 'Créer mon compte' : 'Se connecter' }}</button>
        </form>
        <button class="link" :disabled="busy" @click="changeMode(!registering)">
          {{ registering ? 'Déjà inscrit ? Se connecter' : 'Créer un compte' }}
        </button>
      </template>
      <p class="notice" role="status">{{ message }}</p>
      <RouterLink v-if="!busy" class="link" to="/">
        {{ auth.user ? 'Retour à l’accueil' : 'Continuer sans se connecter' }}
      </RouterLink>
    </main>
  </div>
</template>

<style scoped src="./style.css"></style>
<style scoped>
.auth-page {
  display: flow-root;
  min-height: 100vh;
  background: #f4f3ec;
  color: #162e2b;
  font: 16px/1.5 system-ui, sans-serif;
}
</style>
