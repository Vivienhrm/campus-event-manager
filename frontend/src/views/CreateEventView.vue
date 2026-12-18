<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import NavBar from '../components/NavBar.vue'
import { useAuthStore } from '../stores/auth'
import { ApiError } from '../api'
import { createEvent, parisISO, validateEvent } from '../services/createEvent'
import type { EventDetail } from '../types/event'

const auth = useAuthStore()
const router = useRouter()
const empty = () => ({ title: '', description: '', location: '', start: '', end: '',
  capacity: '', paid: false, price: '' })
const form = ref(empty())
const busy = ref(false)
const error = ref('')
const saved = ref<EventDetail | null>(null)
const date = computed(() => new Date(form.value.start.slice(0, 10) + 'T12:00Z'))
const price = computed(() => form.value.paid ? Number(form.value.price) : null)
const shortDate = (d: string) => d.slice(0, 10).split('-').reverse().join('/')
watch(() => auth.user, user => {
  if (!user) void router.replace('/auth')
}, { immediate: true })

async function submit() {
  const token = auth.token
  if (!token || !auth.canCreateEvent || busy.value || saved.value) return
  const f = form.value
  error.value = ''
  busy.value = true
  try {
    const body = {
      title: f.title.trim(), description: f.description.trim(), location: f.location.trim(),
      capacity: Number(f.capacity), price: price.value,
      startAt: parisISO(f.start), endAt: parisISO(f.end),
    }
    const problem = validateEvent(body)
    if (problem) { error.value = problem; return }
    const created = await createEvent(body, token)
    if (token !== auth.token) return
    saved.value = created
    form.value = empty()
    window.scrollTo(0, 0)
  } catch (e) {
    if (token !== auth.token) return
    if (e instanceof ApiError && e.status === 401) {
      await auth.logout()
      return
    }
    if (e instanceof ApiError && e.status === 403) error.value = 'Droits insuffisants pour créer un événement.'
    else if (e instanceof Error && !(e instanceof TypeError)) error.value = e.message
    else error.value = 'Envoi non confirmé. Vérifie ta connexion.'
  } finally { busy.value = false }
}
</script>
<template>
  <div class="page">
    <NavBar />
    <main v-if="auth.user">
      <RouterLink to="/">← Retour à l’agenda</RouterLink>
      <p class="tag">ESPACE ORGANISATEUR</p>
      <h1>Créer un événement</h1>
      <section v-if="!auth.canCreateEvent">Cette page est réservée aux organisateurs et aux administrateurs.</section>
      <section v-else-if="saved" role="status">
        <h2>Proposition envoyée</h2>
        <b>{{ saved.title }}</b>
        <p>En attente de validation · {{ saved.remainingPlaces }} places</p>
        <p>Un administrateur doit approuver ta proposition avant sa publication dans l’agenda.</p>
        <button @click="saved = null">Créer un autre événement</button>
      </section>
      <form v-else @submit.prevent="submit" @input="error = ''">
        <fieldset :disabled="busy">
          <section>
            <h2>Informations</h2>
            <label>Titre de l’événement<input v-model="form.title" required minlength="3" maxlength="255" placeholder="Initiation à la sérigraphie"></label>
            <label>Description <small>{{ form.description.length }} / 5 000</small>
              <textarea v-model="form.description" required maxlength="5000" rows="4" placeholder="Présente le programme et les informations pratiques…"></textarea>
            </label>
            <label>Lieu<input v-model="form.location" required maxlength="255" placeholder="Campus d’Anglet, atelier B12"></label>
          </section>
          <section>
            <div class="row"><h2>Date et horaires</h2><small>Heure de Paris</small></div>
            <div class="pair">
              <label>Début<input v-model="form.start" type="datetime-local" required></label>
              <label>Fin<input v-model="form.end" type="datetime-local" required></label>
            </div>
          </section>
          <section>
            <h2>Places et tarif</h2>
            <div class="pair">
              <label>Nombre de places<input v-model="form.capacity" type="number" min="1" step="1" required></label>
              <label>Tarif<select v-model="form.paid"><option :value="false">Gratuit</option><option :value="true">Payant</option></select></label>
            </div>
            <div v-if="form.paid">
              <label>Prix indicatif en euros<input v-model="form.price" type="number" min="0" step="0.01" required></label>
              <small>Aucun paiement sur la plateforme.</small>
            </div>
          </section>
        </fieldset>
        <aside>
          <div class="tag">APERÇU DANS L’AGENDA</div>
          <article>
            <div class="cover">
              <svg viewBox="0 0 400 148" aria-hidden="true"><circle cx="293" cy="68" r="95" fill="#86d4ad"/><path d="M75 148L187 16l115 132" fill="#f3cf83"/><path d="M223 148Q232 9 400 19V148" fill="#ec906e"/><g stroke="#fff4d8" fill="none" stroke-width="2" transform="rotate(-22 290 80)"><ellipse cx="288" cy="90" rx="32" ry="17"/><ellipse cx="288" cy="90" rx="39" ry="21"/><ellipse cx="288" cy="90" rx="46" ry="25"/><ellipse cx="288" cy="90" rx="53" ry="29"/><ellipse cx="288" cy="90" rx="60" ry="33"/><ellipse cx="288" cy="90" rx="67" ry="37"/><ellipse cx="288" cy="90" rx="74" ry="41"/><ellipse cx="288" cy="90" rx="81" ry="45"/><ellipse cx="288" cy="90" rx="88" ry="49"/><ellipse cx="288" cy="90" rx="95" ry="53"/></g></svg>
              <div class="stamp"><b>{{ form.start.slice(8,10) || '—' }}</b>
                {{ form.start ? date.toLocaleString('fr-FR',{month:'short',timeZone:'UTC'}) : '' }}
              </div>
            </div>
            <div class="body">
              <h3>{{ form.title || 'Titre de l’événement' }}</h3>
              <p v-if="form.start">{{ shortDate(form.start) }} · {{ form.start.slice(11) }}
                <span v-if="form.end"> – {{ form.start.slice(0,10) !== form.end.slice(0,10) ? shortDate(form.end) : '' }} {{ form.end.slice(11) }}</span>
              </p>
              <p v-else>Date à préciser</p>
              <p>{{ form.location || 'Lieu à préciser' }}</p>
              <div class="row bottom"><span>{{ form.capacity || '—' }} {{ Number(form.capacity) === 1 ? 'place' : 'places' }}</span>
                <span>{{ price === null ? 'Gratuit' : form.price === '' ? 'Prix à préciser' : price.toLocaleString('fr-FR',{style:'currency',currency:'EUR'}) }}</span>
              </div>
            </div>
          </article>
          <div class="note"><b>Validation avant publication</b><p>Un administrateur examinera ta proposition avant qu’elle apparaisse dans l’agenda.</p></div>
          <p v-if="error" id="error" role="alert">{{ error }}</p>
          <button :disabled="busy">{{ busy ? 'Envoi en cours…' : 'Envoyer pour validation →' }}</button>
        </aside>
      </form>
    </main>
  </div>
</template>

<style scoped>

*{box-sizing:border-box}
.page{min-height:100vh;margin:0;color:#153a32;background:#f8f7f1;font:15px/1.5 system-ui,sans-serif}
main{width:min(1100px,92%);margin:auto}
.row{display:flex;align-items:center;gap:12px}
.avatar{margin-left:auto;background:#175b49;color:white;border-radius:50%;width:41px;text-align:center;line-height:41px}
main{padding:35px 0 64px}
h1,h2,h3{font:400 44px/1.12 Georgia,serif;margin:8px 0 28px}
h2{font-size:25px;margin:0 0 17px}
h3{font-size:27px;margin:6px 0 12px;overflow-wrap:anywhere}
small,.hint{color:#516f65;font-size:13px;font-weight:450}
.tag{font-size:11px;letter-spacing:1.6px;color:#18644e;font-weight:750}
form,.pair{display:grid;grid-template-columns:1.75fr 1fr;gap:28px;align-items:start}
.pair{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
article,section{background:white;border:1px solid #d5ded6;border-radius:16px;min-width:0}
section{padding:26px 30px;margin-bottom:18px}
label{display:block;font-weight:600;font-size:14px}
input,textarea,button,select{font:inherit;color:inherit;min-width:0;width:100%;padding:11px;border:1px solid #aebfb7;border-radius:8px;background:white;margin:6px 0 15px;font-weight:400;min-height:44px}
textarea{resize:vertical;display:block}
input:focus,textarea:focus,select:focus{outline:2px solid #339775}
label small{float:right}
section>:last-child input,section>:last-child select{margin-bottom:0}
aside{position:sticky;top:20px;min-width:0}
article{overflow:hidden;margin:12px 0 18px}
.cover{position:relative;background:#135643}
.cover svg{display:block;width:100%}
.stamp{position:absolute;top:16px;left:16px;background:#fffdf5;text-align:center;padding:8px 15px;border-radius:10px;font-weight:600}
.stamp b{display:block;font: bold 27px Georgia}
.body{padding:22px;overflow-wrap:anywhere}
.body p{margin:5px 0}
.bottom{border-top:1px solid #dee5de;margin-top:18px;padding-top:14px;justify-content:space-between;font-weight:600}
button{background:#115c49;border:0;color:white;cursor:pointer;font-weight:650;padding:14px}
button:hover{background:#083f32}
.note{font-size:14px;padding:14px 16px;background:#e6efe6;border-radius:10px;margin-bottom:10px}
.note p{margin:4px 0}
#error{color:#9e3326}
.row h2{margin-bottom:0}
section>.row{margin-bottom:16px}

@media(max-width:780px){form{grid-template-columns:100%;gap:0}
section{padding:20px}
h1{font-size:35px}
aside{position:static}
.pair{grid-template-columns:100%}
main{padding-top:24px}
}


fieldset{margin:0;padding:0;border:0;min-width:0}a{color:#155d4c}button:disabled{opacity:.6;cursor:wait}section{overflow-wrap:anywhere}label{min-width:0}
</style>
