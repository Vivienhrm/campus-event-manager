<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import NavBar from '../components/NavBar.vue'
import { useAuthStore } from '../stores/auth'
import { ApiError } from '../api'
import { getMyRequests, submitRequest } from '../services/organizerRequests'
import type { OrganizerRequest } from '../types/organizerRequest'

const auth = useAuthStore()
const router = useRouter()
const history = ref<OrganizerRequest[]>([])
const text = ref('')
const length = computed(() => Array.from(text.value.trim()).length)
const valid = computed(() => length.value >= 20 && length.value <= 1000)
const pending = computed(() => history.value.some(item => item.status === 'PENDING'))
const labels = { PENDING: 'En attente', ACCEPTED: 'Acceptée', REJECTED: 'Refusée' }
const loading = ref(false)
const sending = ref(false)
const failed = ref(false)
const message = ref('')
const date = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeZone: 'Europe/Paris' })

async function run(send = false) {
  const token = auth.token
  if (!token || !auth.user) return void router.replace('/auth')
  if (auth.user.role !== 'MEMBER' || loading.value || sending.value) return
  if (send && (!valid.value || pending.value || failed.value)) return
  sending.value = send
  loading.value = !send
  failed.value = false
  message.value = ''
  let refresh = false
  try {
    if (send) {
      const row = await submitRequest(token, text.value.trim())
      if (token !== auth.token) return
      history.value.unshift(row)
      text.value = ''
      message.value = 'Ta demande a bien été envoyée.'
    } else {
      const rows = await getMyRequests(token)
      if (token === auth.token) history.value = rows
    }
  } catch (error) {
    if (token !== auth.token) return
    const code = error instanceof ApiError ? error.status : 0
    if (code === 401) {
      await auth.logout()
      await router.replace('/auth')
    } else if (code === 409 && send) {
      refresh = true
    } else if (code === 403) {
      failed.value = true
      message.value = 'Tu disposes déjà des droits d’organisation. Reconnecte-toi pour actualiser ton profil.'
    } else if (code === 400 && send) {
      message.value = error instanceof Error ? error.message : 'Vérifie ta motivation.'
    } else {
      failed.value = true
      message.value = send ? 'Envoi non confirmé. Vérifie ton historique avant de réessayer.'
        : 'Impossible de charger tes demandes.'
    }
  } finally {
    sending.value = false
    loading.value = false
  }
  if (refresh) await run()
}

watch(() => auth.token, () => {
  history.value = []
  text.value = ''
  void run()
}, { immediate: true })
</script>

<template>
  <div class="page">
    <NavBar />
    <main v-if="auth.user">
      <RouterLink to="/">← Retour à l’agenda</RouterLink>
      <h1>Devenir organisateur</h1>
      <p v-if="auth.user.role !== 'MEMBER'">Tu peux déjà organiser des événements.</p>
      <p v-else-if="loading" role="status">Chargement de tes demandes…</p>
      <template v-else>
        <p v-if="message" role="status">{{ message }}</p>
        <button v-if="failed" @click="run()">Actualiser mes demandes</button>
        <template v-else>
          <section v-if="pending">
            <h2>Demande en attente</h2>
            <p>Un administrateur va examiner ta demande. Tu restes membre pendant cet examen.</p>
            <button @click="run()">Actualiser le statut</button>
          </section>
          <section v-else-if="history[0]?.status === 'ACCEPTED'">
            <h2>Demande acceptée</h2>
            <p>Reconnecte-toi pour accéder à tes nouveaux droits.</p>
            <button @click="auth.logout()">Se déconnecter</button>
          </section>
          <form v-else @submit.prevent="run(true)">
            <p v-if="history[0]?.status === 'REJECTED'">Ta dernière demande a été refusée. Tu peux en envoyer une nouvelle.</p>
            <p v-else>Pour proposer des événements sur le campus, explique ton projet à l’équipe de modération.</p>
            <label for="reason">Ta motivation</label>
            <textarea id="reason" v-model="text" rows="6" required :disabled="sending"
              aria-describedby="hint" placeholder="Je souhaite organiser…" />
            <small id="hint">20 caractères minimum · {{ length }} / 1 000</small>
            <button :disabled="sending || !valid">{{ sending ? 'Envoi…' : 'Envoyer ma demande' }}</button>
          </form>
          <h2 v-if="history.length">Mes demandes</h2>
          <article v-for="row in history" :key="row.id">
            <strong :class="row.status">{{ labels[row.status] }}</strong>
            <small>Envoyée le {{ date.format(new Date(row.createdAt)) }}</small>
            <p>{{ row.motivation }}</p>
            <small v-if="row.reviewedAt">Traitée le {{ date.format(new Date(row.reviewedAt)) }}</small>
          </article>
        </template>
      </template>
    </main>
  </div>
</template>

<style scoped>
.page { min-height:100vh; background:#f8f7f1; color:#153a32; font:16px/1.5 system-ui,sans-serif }
main { width:min(740px,91%); margin:auto; padding:2rem 0 5rem }
a,label { color:#155d4c; font-weight:650 }
h1 { font:normal clamp(2rem,6vw,3rem) Georgia,serif; margin:1.5rem 0 }
h2 { font-size:1.25rem }
form,section,article { background:white; padding:clamp(1rem,4vw,2rem); border:1px solid #d5e0dc; border-radius:16px; margin:1rem 0 2rem }
form,section { border-top:5px solid #155d4c }
form p,section h2 { margin-top:0 }
textarea { display:block; box-sizing:border-box; width:100%; margin:.5rem 0; resize:vertical; border:1px solid #86a79c; border-radius:9px; font:inherit; padding:.9rem }
small { color:#50685f }
button { display:block; font:inherit; font-weight:650; color:white; background:#155d4c; padding:.75rem 1.3rem; border:0; border-radius:9px; cursor:pointer; margin-top:1rem }
button:disabled { background:#e1ebe7; color:#49685f; cursor:default }
strong { display:inline-block; padding:.2rem .7rem; margin-right:1rem; border-radius:1rem; background:#f9edcc; color:#754700 }
.ACCEPTED { background:#def4e5; color:#145742 }
.REJECTED { background:#fce6dd; color:#922e19 }
article p { white-space:pre-wrap; overflow-wrap:anywhere }
</style>
