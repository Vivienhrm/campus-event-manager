<script setup lang="ts">
import AdminTabs from '../components/AdminTabs.vue'
import EventActions from '../components/EventActions.vue'
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import NavBar from '../components/NavBar.vue'
import { useAuthStore } from '../stores/auth'
import { ApiError } from '../api'
import { reviewEvent, type Decision, getAdminEvents, type AdminEvent } from '../services/adminEvents'
import type { EventStatus } from '../types/event'

const auth = useAuthStore()
const router = useRouter()
const allowed = computed(() => auth.user?.role === 'ADMIN' || auth.user?.role === 'SUPERADMIN')
const labels: Record<EventStatus, string> = {
  PENDING: 'En attente', APPROVED: 'Validés', REJECTED: 'Refusés', CANCELLED: 'Annulés',
}
const status = ref<EventStatus>('PENDING')
const rows = ref<AdminEvent[]>([])
const loading = ref(true)
const error = ref('')
const retry = ref(0)
const paris = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', dateStyle: 'medium', timeStyle: 'short',
})
const date = (iso: string) => paris.format(new Date(iso))
const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

watch([() => auth.token, allowed, status, retry], async ([token, admin, filter], _, cleanup) => {
  const controller = new AbortController()
  cleanup(() => controller.abort())
  rows.value = []
  error.value = ''
  if (!token || !auth.user) return void router.replace('/auth')
  if (!admin) return
  loading.value = true
  try {
    const result = await getAdminEvents(token, filter, controller.signal)
    if (!controller.signal.aborted) {
      rows.value = [...result].sort((a,b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    }
  } catch (e) {
    if (controller.signal.aborted) return
    const code = e instanceof ApiError ? e.status : 0
    if (code === 401) {
      await auth.logout()
      return
    }
    error.value = code === 403 ? 'Ton compte ne dispose pas des droits nécessaires.'
      : code === 404 ? 'La liste de modération est indisponible sur ce serveur (404).'
      : 'Impossible de charger les événements. Vérifie ta connexion.'
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}, { immediate: true })
const busy = ref(false)
const notice = ref('')
function refresh(message: string) {
  notice.value = message
  retry.value++
}
const decisionLabels: Record<Decision, string> = {
  APPROVED: 'Valider et publier',
  REJECTED: 'Refuser',
}
watch(status, () => { notice.value = '' })

async function review(event: AdminEvent, decision: Decision) {
  const token = auth.token
  if (busy.value || !token || !allowed.value || event.status !== 'PENDING') return
  if (!window.confirm(decisionLabels[decision] + ' « ' + event.title + ' » ?')) return
  busy.value = true
  notice.value = ''
  try {
    await reviewEvent(token, event.id, decision)
    if (token !== auth.token) return
    notice.value = '« ' + event.title + (decision === 'APPROVED' ? ' » a été validé.' : ' » a été refusé.')
    retry.value++
  } catch (e) {
    if (token !== auth.token) return
    const code = e instanceof ApiError ? e.status : 0
    if (code === 401) {
      await auth.logout()
      return
    }
    if (code === 409 || code === 404) {
      notice.value = code === 409 ? 'Cet événement a déjà été traité.' : 'Cet événement a été supprimé.'
      retry.value++
    } else {
      notice.value = code === 403 ? 'Action non autorisée.' : 'Décision non confirmée. Actualise la liste avant de réessayer.'
    }
  } finally { busy.value = false }
}
</script>

<template>
  <div class="page">
    <NavBar />
    <main v-if="auth.user">
      <RouterLink to="/">← Retour à l’agenda</RouterLink>
      <AdminTabs v-if="allowed" />
      <p class="tag">ADMINISTRATION</p>
      <h1>Modération des événements</h1>
      <section v-if="!allowed" role="alert">Cette page est réservée aux administrateurs.</section>
      <template v-else>
        <div class="filters" role="group" aria-label="Statut des événements">
          <button v-for="(label, key) in labels" :key="key" :aria-pressed="status === key"
            :disabled="busy" @click="status = key">{{ label }}</button>
        </div>
        <p v-if="notice" role="status">{{ notice }}</p>
        <p v-if="loading" role="status">Chargement des événements…</p>
        <section v-else-if="error" role="alert">
          {{ error }} <button @click="retry++">Réessayer</button>
        </section>
        <section v-else-if="!rows.length" role="status">
          {{ status === 'PENDING' ? 'Aucun événement en attente de validation.' : 'Aucun événement avec ce statut.' }}
        </section>
        <template v-else>
          <div class="summary">
            <span role="status">{{ rows.length }} événement{{ rows.length > 1 ? 's' : '' }} · Demandes les plus anciennes en premier</span>
            <button :disabled="busy" @click="retry++">Actualiser</button>
          </div>
          <article v-for="event in rows" :key="event.id">
            <div>
              <small>Proposé le {{ date(event.createdAt) }} par {{ event.organizer.firstName }} {{ event.organizer.lastName }}</small>
              <h2>{{ event.title }}</h2>
              <p>{{ event.location }}</p>
              <p>Du {{ date(event.startAt) }} au {{ date(event.endAt) }}</p>
            </div>
            <div class="facts">
              <strong>{{ event.price ? euros.format(event.price) : 'Gratuit' }}</strong>
              <p>{{ event.capacity }} {{ event.capacity === 1 ? 'place' : 'places' }}</p>
            </div>
            <EventActions admin :event="event" :disabled="busy" @refresh="refresh" />
            <div v-if="status === 'PENDING' && event.status === 'PENDING'" class="decisions">
              <button class="reject" :disabled="busy" @click="review(event, 'REJECTED')">Refuser</button>
              <button class="approve" :disabled="busy" @click="review(event, 'APPROVED')">Valider</button>
            </div>
          </article>
        </template>
      </template>
    </main>
  </div>
</template>

<style scoped>
.page{min-height:100vh;background:#f8f7f1;color:#153a32;font:16px/1.5 system-ui,sans-serif}
main{width:min(980px,91%);margin:auto;padding:2rem 0 5rem}
a{color:#155d4c;font-weight:650}
.tag{font-size:.75rem;letter-spacing:.13em;font-weight:750;margin:2rem 0 .4rem;color:#17624e}
h1{font:normal clamp(2rem,5vw,3rem)/1.12 Georgia,serif;margin:0 0 1.5rem}
.filters,.summary,article{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}
.filters{margin-bottom:1.4rem}
button{color:#155d4c;background:transparent;border:1px solid #99b4a9;border-radius:2rem;padding:.55rem 1rem;font:inherit;font-weight:600;cursor:pointer}
button[aria-pressed=true],button:hover{background:#155d4c;color:white}
.summary,article{justify-content:space-between}
.summary,small{font-size:.9rem;color:#50695f}
section,article{background:white;border:1px solid #d5ded6;border-radius:16px;padding:clamp(1rem,3vw,1.6rem);margin-top:1rem;overflow-wrap:anywhere}
h2{font-size:1.3rem;line-height:1.25;margin:.6rem 0}
p{margin:.25rem 0}
.facts{background:#edf5ee;padding:.8rem 1.2rem;border-radius:12px;min-width:7rem}
@media(max-width:620px){.facts{display:flex;width:100%;justify-content:space-between;align-items:center}}
.decisions{display:flex;gap:.7rem;justify-content:flex-end;flex-basis:100%;border-top:1px solid #d5ded6;padding-top:1rem}
button.reject{color:#902b1a;border-color:#c5877c;background:#fff7f5}
button.reject:hover{background:#fae3de}
button.approve{background:#155d4c;color:white}
button:disabled{cursor:wait;opacity:.6}
</style>
