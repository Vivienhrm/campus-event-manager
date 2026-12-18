<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import NavBar from '../components/NavBar.vue'
import AdminTabs from '../components/AdminTabs.vue'
import { useAuthStore } from '../stores/auth'
import { ApiError } from '../api'
import { decideRequest, type RequestDecision, getRequests, type AdminRequest, type RequestStatus } from '../services/adminRequests'

const auth = useAuthStore()
const router = useRouter()
const allowed = computed(() => auth.user?.role === 'ADMIN' || auth.user?.role === 'SUPERADMIN')
const labels: Record<RequestStatus, string> = {
  PENDING: 'En attente', ACCEPTED: 'Acceptées', REJECTED: 'Refusées',
}
const status = ref<RequestStatus>('PENDING')
const rows = ref<AdminRequest[]>([])
const loading = ref(true)
const error = ref('')
const retry = ref(0)
const paris = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', dateStyle: 'medium', timeStyle: 'short',
})
const date = (value: string) => paris.format(new Date(value))

watch([() => auth.token, allowed, status, retry], async ([token, admin, filter], _, cleanup) => {
  const controller = new AbortController()
  cleanup(() => controller.abort())
  rows.value = []
  error.value = ''
  if (!token || !auth.user) return void router.replace('/auth')
  if (!admin) return
  loading.value = true
  try {
    const data = await getRequests(token, filter, controller.signal)
    if (!controller.signal.aborted) {
      rows.value = [...data].sort((a,b) => Date.parse(a.createdAt) - Date.parse(b.createdAt))
    }
  } catch (e) {
    if (controller.signal.aborted) return
    const code = e instanceof ApiError ? e.status : 0
    if (code === 401) {
      await auth.logout()
      return
    }
    error.value = code === 403 ? 'Accès réservé aux administrateurs.'
      : 'Impossible de charger les demandes.'
  } finally {
    if (!controller.signal.aborted) loading.value = false
  }
}, { immediate: true })
const modal = ref<HTMLDialogElement>()
const selected = ref<AdminRequest>()
const decision = ref<RequestDecision>('ACCEPTED')
const busy = ref(false)
const notice = ref('')
watch(status, () => { notice.value = '' })

function confirmDecision(row: AdminRequest, choice: RequestDecision) {
  if (busy.value || row.status !== 'PENDING' || !allowed.value) return
  selected.value = row
  decision.value = choice
  notice.value = ''
  modal.value?.showModal()
}

async function submit() {
  const token = auth.token
  const row = selected.value
  if (!row || busy.value || !token || !allowed.value || row.status !== 'PENDING') return
  busy.value = true
  try {
    await decideRequest(token, row.id, decision.value)
    if (token !== auth.token) return
    const name = row.user.firstName + ' ' + row.user.lastName
    notice.value = decision.value === 'ACCEPTED'
      ? name + ' pourra organiser des événements après reconnexion.'
      : 'La demande de ' + name + ' a été refusée.'
    retry.value++
  } catch (e) {
    if (token !== auth.token) return
    const code = e instanceof ApiError ? e.status : 0
    if (code === 401) {
      await auth.logout()
      return
    }
    if (code === 409 || code === 404) {
      notice.value = code === 404 ? 'Cette demande n’existe plus.'
        : e instanceof ApiError && e.message === 'User is already an organizer'
          ? 'Ce compte dispose déjà des droits d’organisation.'
          : 'Cette demande a déjà été traitée.'
      retry.value++
    } else {
      notice.value = code === 403 ? 'Action non autorisée.'
        : 'Décision non confirmée. Actualise les demandes avant de réessayer.'
    }
  } finally {
    busy.value = false
    modal.value?.close()
    selected.value = undefined
  }
}
</script>

<template>
  <div class="page">
    <NavBar />
    <main v-if="auth.user">
      <RouterLink to="/">← Retour à l’agenda</RouterLink>
      <section v-if="!allowed" role="alert">Accès réservé aux administrateurs.</section>
      <template v-else>
        <AdminTabs />
        <p class="tag">ADMINISTRATION</p>
        <h1>Demandes organisateurs</h1>
        <div class="filters" role="group" aria-label="Statut des demandes">
          <button v-for="(label, key) in labels" :key="key" :aria-pressed="status === key"
            @click="status = key">{{ label }}</button>
          <button class="reload" @click="retry++">Actualiser</button>
        </div>
        <p v-if="notice" role="status">{{ notice }}</p>
        <dialog ref="modal" aria-labelledby="review-title" @cancel="busy && $event.preventDefault()">
          <template v-if="selected">
            <h2 id="review-title">{{ decision === 'ACCEPTED' ? 'Accepter cette demande ?' : 'Refuser cette demande ?' }}</h2>
            <p>{{ selected.user.firstName }} {{ selected.user.lastName }} · {{ selected.user.email }}</p>
            <p v-if="decision === 'ACCEPTED'">Ce compte deviendra organisateur. Ses sessions seront révoquées et une reconnexion sera nécessaire.</p>
            <p v-else>Ce membre pourra soumettre une nouvelle demande.</p>
            <div class="actions">
              <button autofocus :disabled="busy" @click="modal?.close()">Retour</button>
              <button :disabled="busy" :class="decision === 'ACCEPTED' ? 'accept' : 'reject'" @click="submit">
                {{ busy ? 'En cours…' : decision === 'ACCEPTED' ? 'Confirmer l’acceptation' : 'Confirmer le refus' }}
              </button>
            </div>
          </template>
        </dialog>
        <p v-if="loading" role="status">Chargement des demandes…</p>
        <section v-else-if="error" role="alert">{{ error }}</section>
        <section v-else-if="!rows.length" role="status">
          {{ status === 'PENDING' ? 'Aucune demande en attente.' : 'Aucune demande avec ce statut.' }}
        </section>
        <template v-else>
          <small>{{ rows.length }} demande{{ rows.length > 1 ? 's' : '' }} · Les plus anciennes en premier</small>
          <article v-for="row in rows" :key="row.id">
            <div class="head">
              <div>
                <h2>{{ row.user.firstName }} {{ row.user.lastName }}</h2>
                <span>{{ row.user.email }}</span>
              </div>
              <small>Reçue le {{ date(row.createdAt) }}</small>
            </div>
            <p class="reason">{{ row.motivation }}</p>
            <small v-if="row.reviewedAt">Traitée le {{ date(row.reviewedAt) }}</small>
            <div v-if="row.status === 'PENDING' && status === 'PENDING'" class="actions">
              <button class="reject" :disabled="busy" @click="confirmDecision(row, 'REJECTED')">Refuser</button>
              <button class="accept" :disabled="busy" @click="confirmDecision(row, 'ACCEPTED')">Accepter</button>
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
.filters,.head{display:flex;align-items:center;gap:.6rem;flex-wrap:wrap}
.filters{margin-bottom:1.4rem}
button{color:#155d4c;background:transparent;border:1px solid #99b4a9;border-radius:2rem;padding:.55rem 1rem;font:inherit;font-weight:600;cursor:pointer}
button[aria-pressed=true],button:hover{background:#155d4c;color:white}
.reload{margin-left:auto}
.head{justify-content:space-between}
small,span{font-size:.9rem;color:#50695f}
section,article{background:white;border:1px solid #d5ded6;border-radius:16px;padding:clamp(1rem,3vw,1.6rem);margin-top:1rem;overflow-wrap:anywhere}
h2{font-size:1.25rem;margin:0}
.reason{white-space:pre-wrap;background:#f5f8f5;padding:1rem;border-radius:10px}
@media(max-width:600px){.reload{margin-left:0}}
.actions{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:.7rem}
button.accept{background:#155d4c;color:white}
button.reject{color:#902b1a;border-color:#c5877c;background:#fff7f5}
button.reject:hover{background:#fae3de}
button:disabled{opacity:.6;cursor:wait}
dialog{box-sizing:border-box;width:min(510px,94%);border:0;border-radius:16px;padding:1.6rem;color:#153a32;overflow-wrap:anywhere}
dialog::backdrop{background:#0b302973}
</style>
