<script setup lang="ts">
import EventActions from '../components/EventActions.vue'
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import NavBar from '../components/NavBar.vue'
import { ApiError } from '../api'
import { getMyEvent, type MyEventDetail } from '../services/myEvents'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const event = ref<MyEventDetail | null>(null)
const retry = ref(0)
const notice = ref('')
function refresh(message: string) {
  notice.value = message
  retry.value++
}
const error = ref('')
const canRetry = ref(false)
const labels = {
  PENDING: 'En attente de validation', APPROVED: 'Validé',
  REJECTED: 'Refusé', CANCELLED: 'Annulé',
}
const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })
const formatter = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'Europe/Paris', dateStyle: 'medium', timeStyle: 'short',
})
const date = (value: string) => formatter.format(new Date(value))
const rate = computed(() => event.value?.capacity
  ? Math.round(100 * event.value.registrationsCount / event.value.capacity) : 0)

watch([() => route.params.id, () => auth.token, () => auth.canCreateEvent, retry],
  async ([rawId, token, allowed], _, cleanup) => {
    const controller = new AbortController()
    cleanup(() => controller.abort())
    event.value = null
    error.value = ''
    canRetry.value = false
    if (route.name !== 'my-event') return
    if (!auth.user || !token) return void router.replace('/auth')
    if (!allowed) {
      error.value = 'Cette page est réservée aux organisateurs et aux administrateurs.'
      return
    }
    const id = Number(rawId)
    if (!/^\d+$/.test(String(rawId)) || !Number.isSafeInteger(id) || id < 1) {
      error.value = 'Événement introuvable.'
      return
    }
    try {
      const row = await getMyEvent(token, id, controller.signal)
      if (!controller.signal.aborted) event.value = row
    } catch (e) {
      if (controller.signal.aborted) return
      const status = e instanceof ApiError ? e.status : 0
      if (status === 401) {
        await auth.logout()
      } else if (status === 404) {
        error.value = 'Événement introuvable dans tes événements.'
      } else if (status === 403) {
        error.value = 'Tu ne peux pas consulter cette page.'
      } else {
        error.value = 'Impossible de charger cet événement.'
        canRetry.value = true
      }
    }
  }, { immediate: true })
</script>

<template>
  <div class="page">
    <NavBar />
    <main v-if="auth.user">
      <RouterLink :to="auth.canCreateEvent ? '/mes-evenements' : '/'">
        ← {{ auth.canCreateEvent ? 'Mes événements' : 'Agenda' }}
      </RouterLink>
      <section v-if="error" role="alert">
        {{ error }} <button v-if="canRetry" @click="retry++">Réessayer</button>
      </section>
      <p v-else-if="!event" role="status">Chargement de l’événement…</p>
      <template v-else>
        <div class="heading">
          <h1>{{ event.title }}</h1>
          <strong :class="event.status">{{ labels[event.status] }}</strong>
        </div>
        <EventActions :key="event.id" :event="event" @refresh="refresh" />
        <p v-if="notice" role="status">{{ notice }}</p>
        <div class="stats">
          <section>
            <h2>Inscriptions</h2>
            <b>{{ event.registrationsCount }} / {{ event.capacity }}</b>
            <progress :max="event.capacity" :value="event.registrationsCount" aria-label="Places réservées"></progress>
            <small>{{ rate }} % de remplissage · {{ event.remainingPlaces }} {{ event.remainingPlaces === 1 ? 'place restante' : 'places restantes' }}</small>
          </section>
          <section>
            <h2>Recettes estimées</h2>
            <b>{{ euros.format(event.estimatedRevenue) }}</b>
            <small>{{ event.price ? euros.format(event.price) + ' par personne' : 'Gratuit' }} · Montant indicatif</small>
          </section>
        </div>
        <section>
          <h2>Informations pratiques</h2>
          <dl>
            <dt>Lieu</dt><dd>{{ event.location }}</dd>
            <dt>Début</dt><dd>{{ date(event.startAt) }}</dd>
            <dt>Fin</dt><dd>{{ date(event.endAt) }}</dd>
            <dt>Organisation</dt><dd>{{ event.organizer.firstName }} {{ event.organizer.lastName }}</dd>
          </dl>
          <small>Horaires de Paris</small>
          <p class="description">{{ event.description }}</p>
        </section>
        <section>
          <h2>Participants ({{ event.registrationsCount }})</h2>
          <p v-if="!event.registrants.length">Aucune inscription pour le moment.</p>
          <ul v-else>
            <li v-for="person in event.registrants" :key="person.id">
              <span>{{ person.firstName }} {{ person.lastName }}</span>
              <small>Inscription le {{ date(person.registeredAt) }}</small>
            </li>
          </ul>
        </section>
      </template>
    </main>
  </div>
</template>

<style scoped>
.page{min-height:100vh;background:#f8f7f1;color:#153a32;font:16px/1.5 system-ui,sans-serif}
main{width:min(980px,91%);margin:auto;padding:2rem 0 5rem;overflow-wrap:anywhere}
a,button{color:#155d4c;font:inherit;font-weight:650;cursor:pointer}
.heading,li{display:flex;align-items:center;justify-content:space-between;gap:.75rem;flex-wrap:wrap}
.heading{margin:1.75rem 0}
h1{font:normal clamp(2rem,5vw,3rem)/1.1 Georgia,serif;margin:0;flex:1 1 400px}
strong{font-size:.87rem;padding:.4rem 1rem;border-radius:2rem}
.PENDING{background:#fff0ca;color:#774b00}
.APPROVED{background:#dcf4e3;color:#155d4c}
.REJECTED{background:#ffe5df;color:#962e1c}
.CANCELLED{background:#ececed;color:#46484c}
.stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:1rem}
section{padding:clamp(1rem,3vw,1.6rem);background:white;border:1px solid #d5ded6;border-radius:16px;margin-bottom:1rem}
section[role=alert]{margin-top:1rem}
h2{font-size:1.18rem;margin:0 0 .7rem}
b{display:block;font:normal 2.2rem Georgia,serif;margin-bottom:.6rem}
progress{display:block;width:100%;height:.65rem;accent-color:#155d4c;margin-bottom:.4rem}
small,dt{color:#526a62}
dl{display:grid;grid-template-columns:auto 1fr;gap:.4rem 1.5rem;margin-bottom:.4rem}
dd,ul{margin:0;padding:0}
.description{white-space:pre-line;margin-bottom:0}
li{border-top:1px solid #e0e7e2;padding:.85rem 0}
@media(max-width:620px){.stats,dl{grid-template-columns:1fr}dd{margin-bottom:.5rem}li{align-items:flex-start;flex-direction:column;gap:.1rem}}
</style>
