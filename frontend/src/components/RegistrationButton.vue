<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { ApiError } from '../api'
import { getMyRegistrations, registerToEvent } from '../services/registrations'
import type { EventSummary } from '../types/event'

const props = defineProps<{ event: EventSummary }>()
const emit = defineEmits<{ places: [id: number, count: number] }>()
const auth = useAuthStore()
const router = useRouter()
const state = ref<'checking' | 'ready' | 'sending' | 'registered' | 'closed' | 'retry'>('checking')
const message = ref('')

function started() {
  return Date.parse(props.event.startAt) <= Date.now()
}

async function expired(error: unknown) {
  if (!(error instanceof ApiError) || error.status !== 401) return false
  await auth.logout()
  await router.replace('/auth')
  return true
}

async function check() {
  const token = auth.token
  message.value = ''
  if (started()) {
    state.value = 'closed'
    return
  }
  if (!token || !auth.user) return
  state.value = 'checking'
  try {
    const registrations = await getMyRegistrations(token)
    if (token !== auth.token) return
    const mine = registrations.find(item => item.event.id === props.event.id)
    state.value = mine ? 'registered' : 'ready'
    if (mine) emit('places', mine.event.id, mine.event.remainingPlaces)
  } catch (error) {
    if (token !== auth.token || await expired(error)) return
    state.value = 'retry'
    message.value = 'Impossible de vérifier tes inscriptions.'
  }
}

watch(() => auth.token, check, { immediate: true })

async function register() {
  const token = auth.token
  if (!token || state.value !== 'ready' || !props.event.remainingPlaces) return
  if (started()) {
    state.value = 'closed'
    return
  }
  state.value = 'sending'
  message.value = ''
  try {
    const { event } = await registerToEvent(props.event.id, token)
    if (token !== auth.token) return
    emit('places', event.id, event.remainingPlaces)
    state.value = 'registered'
    message.value = 'Ton inscription est confirmée.'
  } catch (error) {
    if (token !== auth.token || await expired(error)) return
    if (error instanceof ApiError && error.status === 409) {
      if (error.message === 'Already registered') {
        state.value = 'registered'
        return
      }
      if (error.message === 'Event is full') {
        emit('places', props.event.id, 0)
        state.value = 'ready'
        return
      }
      if (error.message === 'Event has already started') {
        state.value = 'closed'
        return
      }
    }
    if (error instanceof ApiError && error.status === 404) {
      state.value = 'closed'
      message.value = 'Cet événement n’est plus disponible.'
      return
    }
    state.value = 'retry'
    message.value = 'Inscription non confirmée. Vérifie ton inscription avant de réessayer.'
  }
}
</script>

<template>
  <div class="registration" aria-live="polite">
    <strong v-if="state === 'closed'">Inscriptions fermées</strong>
    <strong v-else-if="state === 'registered'">Déjà inscrit</strong>
    <span v-else-if="auth.user && state === 'checking'">Vérification en cours…</span>
    <button v-else-if="state === 'retry'" @click="check">Vérifier à nouveau</button>
    <strong v-else-if="event.remainingPlaces <= 0">Complet</strong>
    <RouterLink v-else-if="!auth.user" to="/auth">Se connecter pour s’inscrire</RouterLink>
    <button v-else :disabled="state !== 'ready'" @click="register">
      {{ state === 'sending' ? 'Inscription en cours…' : 'S’inscrire à l’événement' }}
    </button>
    <p v-if="message">{{ message }}</p>
  </div>
</template>

<style scoped>
.registration { margin-top: 1.25rem; border-top: 1px solid #d5e0dc; padding-top: 1rem; }
button, a, strong {
  display: block; box-sizing: border-box; width: 100%; padding: .85rem;
  font: inherit; font-weight: 650; text-align: center; border: 0; border-radius: 9px;
  background: #155d4c; color: white; text-decoration: none; cursor: pointer;
}
button:hover, a:hover { background: #104537; }
button:disabled, strong { background: #e4f2eb; color: #155d4c; cursor: default; }
p { margin: .75rem 0 0; }
</style>
