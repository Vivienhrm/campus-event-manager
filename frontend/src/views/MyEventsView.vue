<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import NavBar from '../components/NavBar.vue'
import { useAuthStore } from '../stores/auth'
import { ApiError } from '../api'
import { getMyEvents, type MyEvent } from '../services/myEvents'
import type { EventStatus } from '../types/event'

const auth = useAuthStore()
const router = useRouter()
const labels: Record<EventStatus, string> = {
  PENDING: 'En attente', APPROVED: 'Validé', REJECTED: 'Refusé', CANCELLED: 'Annulé',
}
const filter = ref<EventStatus>()
const rows = ref<MyEvent[]>([])
const loading = ref(true)
const error = ref('')
const retry = ref(0)
const date = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long', timeStyle: 'short', timeZone: 'Europe/Paris',
})

watch([() => auth.token, () => auth.canCreateEvent, filter, retry],
  async ([token, allowed, status], _, cleanup) => {
    let active = true
    cleanup(() => { active = false })
    rows.value = []
    error.value = ''
    if (!token || !auth.user) return void router.replace('/auth')
    if (!allowed) return
    loading.value = true
    try {
      const result = await getMyEvents(token, status)
      if (active) rows.value = result
    } catch (e) {
      if (!active) return
      if (e instanceof ApiError && e.status === 401) {
        await auth.logout()
        return
      }
      error.value = e instanceof ApiError && e.status === 403
        ? 'Ton compte ne permet pas de consulter cette page.'
        : 'Impossible de charger tes événements.'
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
      <div class="heading">
        <h1>Mes événements</h1>
        <RouterLink v-if="auth.canCreateEvent" class="create" to="/creer-evenement">+ Créer un événement</RouterLink>
      </div>
      <p v-if="!auth.canCreateEvent">Cette page est réservée aux organisateurs et aux administrateurs.</p>
      <template v-else>
        <div class="filters" role="group" aria-label="Filtrer par statut">
          <button :aria-pressed="!filter" @click="filter = undefined">Tous</button>
          <button v-for="(label, key) in labels" :key="key" :aria-pressed="filter === key"
            @click="filter = key">{{ label }}</button>
        </div>
        <p v-if="loading" role="status">Chargement de tes événements…</p>
        <section v-else-if="error" role="alert">{{ error }} <button @click="retry++">Réessayer</button></section>
        <section v-else-if="!rows.length" role="status">
          <template v-if="filter">Aucun événement avec ce statut. <button @click="filter = undefined">Voir tous les événements</button></template>
          <template v-else>Tu n’as pas encore créé d’événement.</template>
        </section>
        <article v-for="event in rows" :key="event.id">
          <div class="info">
            <span :class="event.status">{{ labels[event.status] }}</span>
            <h2><RouterLink :to="{ name: 'my-event', params: { id: event.id } }">{{ event.title }} →</RouterLink></h2>
            <time :datetime="event.startAt">{{ date.format(new Date(event.startAt)) }}</time>
            <p>{{ event.location }}</p>
          </div>
          <div class="capacity">
            <b>{{ event.registrationsCount }} / {{ event.capacity }}</b> inscrits
            <progress :value="event.registrationsCount" :max="event.capacity" aria-label="Places réservées"></progress>
            <small>{{ event.remainingPlaces }} {{ event.remainingPlaces === 1 ? 'place restante' : 'places restantes' }}</small>
          </div>
        </article>
      </template>
    </main>
  </div>
</template>

<style scoped>
.page{min-height:100vh;background:#f8f7f1;color:#153a32;font:16px/1.5 system-ui,sans-serif}
main{width:min(980px,91%);margin:auto;padding:2rem 0 5rem}
a{color:#155d4c;font-weight:650}
.heading,.filters,article{display:flex;align-items:center;gap:1rem;flex-wrap:wrap}
.heading,article{justify-content:space-between}
.heading{margin:1rem 0 1.6rem}
h1{font:normal clamp(2.2rem,6vw,3.3rem) Georgia,serif;margin:0}
.filters{gap:.5rem;margin-bottom:1.75rem}
button,.create{font:inherit;font-weight:600;cursor:pointer;padding:.55rem 1rem;border:1px solid #99b4a9;border-radius:2rem;background:transparent;color:#155d4c}
.create,button[aria-pressed=true],button:hover{background:#155d4c;color:white;border-color:#155d4c}
.create{text-decoration:none;border-radius:9px;padding:.75rem 1.15rem}
article{position:relative}
h2 a{text-decoration:none}h2 a::after{content:"";position:absolute;inset:0;border-radius:16px}
article:hover,article:focus-within{box-shadow:0 0 0 2px #23715d}
article,section{background:white;border:1px solid #d5ded6;border-radius:16px;padding:clamp(1rem,3vw,1.6rem);margin-bottom:1rem}
.info{flex:1 1 300px;min-width:0;overflow-wrap:anywhere}
h2{font-size:1.25rem;line-height:1.25;margin:.75rem 0 .4rem}
p{margin:.25rem 0 0}
span{display:inline-block;font-size:.85rem;font-weight:650;border-radius:1rem;padding:.2rem .8rem}
.PENDING{background:#fff0ca;color:#774b00}
.APPROVED{background:#dcf4e3;color:#155d4c}
.REJECTED{background:#ffe5df;color:#962e1c}
.CANCELLED{background:#ececed;color:#46484c}
.capacity{width:min(100%,210px)}
progress{width:100%;display:block;height:.65rem;accent-color:#155d4c;margin:.5rem 0}
small,p{color:#526a62}
@media(max-width:640px){.capacity{width:100%}}
</style>
