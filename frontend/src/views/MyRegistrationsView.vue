<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import NavBar from '../components/NavBar.vue'
import { getMyRegistrations } from '../services/registrations'
import { useAuthStore } from '../stores/auth'
import { ApiError } from '../api'

const router = useRouter()
const auth = useAuthStore()
const when = ref<'upcoming' | 'past'>('upcoming')
const rows = ref<Awaited<ReturnType<typeof getMyRegistrations>>>([])
const loading = ref(true)
const failed = ref(false)
const retry = ref(0)

function paris(date: string, options: Intl.DateTimeFormatOptions) {
  return new Date(date).toLocaleString('fr-FR', { ...options, timeZone: 'Europe/Paris' })
}

// App.vue restaure la session avant de monter la vue.
watch([() => auth.token, () => Boolean(auth.user), when, retry], async ([token, user, period], _, cleanup) => {
  let active = true
  cleanup(() => { active = false })
  rows.value = []
  failed.value = false
  loading.value = true
  if (!token || !user) {
    await router.replace('/auth')
    return
  }
  try {
    const data = await getMyRegistrations(token, period)
    if (active) rows.value = data
  } catch (error) {
    if (!active) return
    if (error instanceof ApiError && error.status === 401) {
      // Réutilise le nettoyage de session du store après refus du profil.
      try { await auth.restoreSession() } catch { if (active) failed.value = true }
      if (active && auth.user) failed.value = true
    } else failed.value = true
  } finally {
    if (active) loading.value = false
  }
}, { immediate: true })
</script>

<template>
  <div class="page">
    <NavBar />
    <main v-if="auth.user">
      <RouterLink to="/">← Retour à l’agenda</RouterLink>
      <h1>Mes inscriptions</h1>
      <div class="filters" role="group" aria-label="Période">
        <button :aria-pressed="when === 'upcoming'" @click="when = 'upcoming'">À venir</button>
        <button :aria-pressed="when === 'past'" @click="when = 'past'">Passés</button>
      </div>
      <p v-if="loading" role="status">Chargement de tes inscriptions…</p>
      <div v-else-if="failed" role="alert">
        <p>Impossible de charger tes inscriptions.</p>
        <button @click="retry++">Réessayer</button>
      </div>
      <section v-else-if="!rows.length" role="status">
        <p>{{ when === 'past' ? 'Aucune inscription passée.' : 'Tu n’as aucune inscription à venir.' }}</p>
        <RouterLink to="/">Consulter l’agenda</RouterLink>
      </section>
      <article v-for="{ id, event, registeredAt } in rows" :key="id">
        <time :datetime="event.startAt">
          <b>{{ paris(event.startAt, { day: '2-digit' }) }}</b>
          {{ paris(event.startAt, { month: 'short' }) }}
        </time>
        <div>
          <span v-if="event.status === 'CANCELLED'" class="cancelled">Événement annulé</span>
          <h2>{{ event.title }}</h2>
          <p>{{ paris(event.startAt, { dateStyle: 'long', timeStyle: 'short' }) }}
            · {{ event.location }}</p>
          <small>Inscription du {{ paris(registeredAt, { dateStyle: 'long' }) }}</small>
        </div>
      </article>
    </main>
  </div>
</template>

<style scoped>
.page { min-height:100vh; background:#f8f7f1; color:#153a32; font:16px/1.5 system-ui,sans-serif }
main { width:min(920px,91%); margin:auto; padding:2rem 0 5rem }
a { color:#155d4c; font-weight:600 }
h1 { font:normal clamp(2rem,6vw,3.4rem) Georgia,serif; margin:1.5rem 0 }
.filters { display:flex; gap:.6rem; margin-bottom:1.6rem }
button { font:inherit; font-weight:600; color:#155d4c; padding:.55rem 1.3rem; background:transparent; border:1px solid #90ab9f; border-radius:2rem; cursor:pointer }
button[aria-pressed=true], button:hover { color:white; background:#155d4c }
article,section { background:white; padding:clamp(1rem,3vw,1.65rem); border:1px solid #d5e0dc; border-radius:16px; margin:1rem 0 }
article { display:flex; gap:clamp(.75rem,3vw,1.6rem); align-items:flex-start; overflow-wrap:anywhere }
time { background:#e2f2e7; color:#125441; border-radius:12px; text-align:center; min-width:4rem; padding:.75rem .15rem }
b { display:block; font-size:1.65rem; line-height:1.1 }
h2 { font-size:1.2rem; line-height:1.3; margin:0 }
p { margin:.4rem 0 }
small { color:#536b63 }
.cancelled { display:inline-block; background:#fce6dd; color:#922e19; font-weight:650; font-size:.85rem; padding:.2rem .65rem; border-radius:1rem; margin-bottom:.5rem }
</style>
