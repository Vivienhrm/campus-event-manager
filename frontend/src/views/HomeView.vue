<script setup lang="ts">
import RegistrationButton from "../components/RegistrationButton.vue"
import { ref, watch } from 'vue'
import NavBar from '../components/NavBar.vue'
import { getEvents, getEventById } from '../services/events'
import type { EventDetail, EventSummary } from '../types/event'

const search = ref('')
const past = ref(false)
const results = ref<EventSummary[]>([])
const loading = ref(true)
const listError = ref('')
const retry = ref(0)
const selected = ref<EventDetail | null>(null)
const details = ref<HTMLDialogElement | null>(null)
const detailError = ref('')

// Une réponse ancienne ne doit pas remplacer les résultats d'une recherche plus récente.
watch([search, past, retry], ([text, isPast], previous, onCleanup) => {
  let active = true
  loading.value = true
  listError.value = ''
  results.value = []
  const timer = window.setTimeout(async () => {
    try {
      const events = await getEvents({
        when: isPast ? 'past' : 'upcoming',
        q: text.trim(),
      })
      if (active) results.value = events
    } catch {
      if (active) listError.value = 'Impossible de charger les événements.'
    } finally {
      if (active) loading.value = false
    }
  }, text && text !== previous?.[0] ? 300 : 0)

  onCleanup(() => {
    active = false
    window.clearTimeout(timer)
  })
}, { immediate: true })

let requestId = 0
async function showDetails(event: EventSummary) {
  const id = ++requestId
  selected.value = null
  detailError.value = ''
  details.value?.showModal()
  try {
    const data = await getEventById(event.id)
    if (id === requestId) selected.value = data
  } catch (error) {
    if (id !== requestId) return
    detailError.value = (error as { status?: number } | null)?.status === 404
      ? 'Cet événement est introuvable ou n’est plus disponible.'
      : 'Impossible de charger le détail de cet événement.'
  }
}

function paris(date: string, options: Intl.DateTimeFormatOptions) {
  return new Date(date).toLocaleString('fr-FR', { ...options, timeZone: 'Europe/Paris' })
}

function price(value: number | null) {
  return value === null || value === 0 ? 'Gratuit'
    : value.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR' })
}

function availability(event: EventSummary) {
  if (Date.parse(event.endAt) <= Date.now()) return 'Terminé'
  if (Date.parse(event.startAt) <= Date.now()) return 'En cours'
  if (!event.remainingPlaces) return 'Complet'
  return event.remainingPlaces === 1 ? '1 place restante' : event.remainingPlaces + ' places restantes'
}
function updatePlaces(id: number, count: number) {
  const card = results.value.find(event => event.id === id)
  if (card) card.remainingPlaces = count
  if (selected.value?.id === id) selected.value.remainingPlaces = count
}
</script>


<template>
  <div class="home">
    <NavBar />
    <main>
      <div class="row intro">
        <h1>Agenda du campus</h1>
        <input v-model="search" type="search" aria-label="Rechercher par titre ou description"
          placeholder="Rechercher par titre ou description…" />
      </div>
      <div class="row tabs">
        <button :aria-pressed="!past" @click="past = false">À venir</button>
        <button :aria-pressed="past" @click="past = true">Passés</button>
        <span v-if="!loading && !listError" id="count" aria-live="polite">{{ results.length }} événement{{ results.length > 1 ? 's' : '' }}</span>
      </div>
      <section id="list" aria-label="Événements">
        <p v-if="loading" role="status">Chargement des événements…</p>
        <p v-else-if="listError" role="alert">
          {{ listError }} <button @click="retry++">Réessayer</button>
        </p>
        <p v-else-if="!results.length" role="status">Aucun événement trouvé.</p>
        <article v-for="event in results" :key="event.id">
          <div class="poster" :class="'p' + (event.id % 3)">
            <span class="date">
              <b>{{ paris(event.startAt, { day: 'numeric' }) }}</b>
              {{ paris(event.startAt, { month: 'short' }) }}
            </span>
          </div>
          <div class="info">
            <small>{{ price(event.price) }}</small>
            <h2>{{ event.title }}</h2>
            <p>{{ paris(event.startAt, { weekday: 'long' }) }} · {{ paris(event.startAt, { timeStyle: 'short' }) }}</p>
            <p>{{ event.location }}</p>
            <div class="bottom">
              <div class="row">
                <span>{{ availability(event) }}</span>
                <button @click="showDetails(event)">Voir les détails →</button>
              </div>
            </div>
          </div>
        </article>
      </section>
      <dialog ref="details" aria-label="Détail de l’événement">
        <form method="dialog"><button class="close">Fermer ×</button></form>
        <p v-if="detailError" role="alert">{{ detailError }}</p>
        <p v-else-if="!selected" role="status">Chargement du détail…</p>
        <template v-else>
          <small>{{ price(selected.price) }}</small>
          <h2 id="event-title">{{ selected.title }}</h2>
          <p>{{ paris(selected.startAt, { dateStyle: 'full', timeStyle: 'short' }) }}<br>Fin · {{ paris(selected.endAt, { dateStyle: 'short', timeStyle: 'short' }) }}</p>
          <p>{{ selected.location }}</p>
          <p>{{ selected.description }}</p>
          <p>Organisation · {{ selected.organizer.firstName }} {{ selected.organizer.lastName }}</p>
          <b>{{ availability(selected) }} · Capacité de {{ selected.capacity }} places</b>
          <RegistrationButton :key="selected.id" :event="selected" @places="updatePlaces" />
        </template>
      </dialog>
    </main>
  </div>
</template>

<style scoped>
* {
  box-sizing: border-box;
}

.home {
  display: flow-root;
  min-height: 100vh;
  background: #f8f7f1;
  color: #153a32;
  font: 16px/1.5 system-ui,sans-serif;
}

main {
  width: min(1120px,91%);
  margin: auto;
}

.row {
  display: flex;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
}


button,input,select {
  font: inherit;
  color: inherit;
}

button,select {
  cursor: pointer;
}

button {
  border: 0;
  background: none;
  font-weight: 600;
  padding: 10px 0;
}

h1,h2 {
  font-family: Georgia,serif;
  font-weight: 400;
  line-height: 1.07;
  letter-spacing: -.04em;
}

h1 {
  font-size: clamp(42px,6vw,74px);
  margin: 0 auto 0 0;
}

.intro {
  margin: 55px 0 30px;
}

input {
  width: min(360px,100%);
  border: 1px solid #b9c9c0;
  background: white;
  padding: 14px 18px;
  border-radius: 10px;
}

.tabs {
  border-bottom: 1px solid #cbd4cc;
  gap: 28px;
}

.tabs button {
  border-bottom: 3px solid transparent;
  padding: 12px 0;
}

.tabs [aria-pressed=true] {
  border-color: #11674e;
  color: #11674e;
}

#count {
  margin-left: auto;
  color: #566c63;
  font-size: 14px;
}

#list {
  display: grid;
  grid-template-columns: repeat(auto-fit,minmax(min(305px,100%),1fr));
  gap: 22px;
  margin: 26px 0 48px;
}

article {
  background: white;
  border: 1px solid #dce1d8;
  overflow: hidden;
  border-radius: 14px;
  display: flex;
  flex-direction: column;
  max-width: 540px;
}

.poster {
  position: relative;
  overflow: hidden;
  height: 165px;
  background: var(--bg);
  color: var(--fg);
  isolation: isolate;
}

.poster:after {
  content: '';
  position: absolute;
  inset: -80% -50% -80% 6%;
  z-index: -1;
  background: repeating-radial-gradient(circle at center,transparent 0 11px,currentColor 12px 17px);
  transform: rotate(-25deg) scaleY(.65);
}

.p1:after {
  background: repeating-linear-gradient(45deg,currentColor 0 18px,transparent 18px 34px);
  border-radius: 50%;
  inset: -30% -15% -40% 36%;
}

.p2:after {
  inset: -10% -16% -16% 38%;
  background: repeating-conic-gradient(currentColor 0 10deg,transparent 10deg 20deg);
  border-radius: 50%;
}

.date {
  display: inline-grid;
  background: #fffdf6;
  color: #143d33;
  text-align: center;
  padding: 9px 13px;
  border-radius: 8px;
  margin: 17px;
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  line-height: 1.2;
}

.date b {
  font:  bold 29px Georgia;
}

.info {
  padding: 20px;
  display: flex;
  flex-direction: column;
  flex: 1;
}

small {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 1px;
  text-transform: uppercase;
  color: #31735d;
}

h2 {
  font-size: 30px;
  margin: 10px 0 15px;
}

p {
  margin: 3px 0;
  color: #52655e;
}

.bottom {
  margin-top: auto;
  padding-top: 20px;
}

.bottom .row {
  border-top: 1px solid #e6e9e3;
  padding-top: 8px;
  justify-content: space-between;
  font-size: 14px;
}

.bottom button {
  color: #10664f;
}

button:hover {
  text-decoration: underline;
}

dialog {
  border: none;
  border-radius: 16px;
  color: inherit;
  padding: 28px;
  width: min(460px,92%);
}

dialog::backdrop {
  background: #0b292475;
}

dialog p {
  margin: 12px 0;
}

.p0 {
  --bg: #154d40;
  --fg: #c3e99e;
}

.p1 {
  --bg: #f9b992;
  --fg: #ac3e27;
}

.p2 {
  --bg: #d6d2fb;
  --fg: #6153ad;
}

.close {
  float: right;
}

dialog h2 {
  clear: both;
}

@media(max-width:700px){.intro {
  margin: 30px 0 15px;
}
.tabs {
  gap: 16px;
}
#count {
  font-size: 12px;
}
}
</style>
<style>
body { margin: 0; }
</style>
