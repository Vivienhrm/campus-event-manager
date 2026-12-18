<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { ApiError } from '../api'
import type { MyEventDetail } from '../services/myEvents'
import { cancelEvent, changes, deleteEvent, localTime, updateEvent } from '../services/eventActions'

const props = defineProps<{ event: MyEventDetail }>()
const emit = defineEmits<{ refresh: [message: string] }>()
const auth = useAuthStore()
const router = useRouter()
const dialog = ref<HTMLDialogElement>()
const mode = ref<'edit' | 'cancel' | 'delete'>('edit')
const busy = ref(false)
const error = ref('')
const draft = () => {
  const e = props.event
  return {
    title: e.title, description: e.description, location: e.location,
    startAt: localTime(e.startAt), endAt: localTime(e.endAt),
    capacity: e.capacity, price: e.price, paid: e.price !== null,
  }
}
const form = ref(draft())
function open(action: typeof mode.value) {
  form.value = draft()
  mode.value = action
  error.value = ''
  dialog.value?.showModal()
}
async function submit() {
  const token = auth.token
  const e = props.event
  if (busy.value || !token) return
  busy.value = true
  error.value = ''
  try {
    if (mode.value === 'delete') {
      await deleteEvent(e.id, token)
      if (dialog.value && auth.token === token) await router.replace('/mes-evenements')
      return
    }
    if (mode.value === 'cancel') {
      if (Date.parse(e.startAt) <= Date.now()) throw new Error('Cet événement a déjà commencé.')
      await cancelEvent(e.id, token)
    } else {
      const patch = changes(e, { ...form.value, price: form.value.paid ? form.value.price : null }, e.registrationsCount)
      await updateEvent(e.id, token, patch)
    }
    if (!dialog.value || auth.token !== token) return
    dialog.value.close()
    emit('refresh', mode.value === 'edit' ? 'Modifications enregistrées.' : 'Événement annulé. Les inscriptions sont conservées.')
  } catch (reason) {
    if (auth.token !== token) return
    if (reason instanceof ApiError) {
      if (reason.status === 401) { await auth.logout(); return }
      const conflicts: Record<string, string> = {
        'Event is cancelled': 'Cet événement a été annulé.',
        'Capacity below current registrations': 'La capacité est inférieure au nombre actuel d’inscrits.',
        'Event cannot be cancelled': 'L’événement est déjà annulé ou a commencé.',
      }
      error.value = reason.status === 403 ? 'Action non autorisée.'
        : reason.status === 404 ? 'Cet événement est introuvable.'
        : conflicts[reason.message] ?? reason.message
    } else {
      error.value = reason instanceof Error && !(reason instanceof TypeError)
        ? reason.message : 'Action non confirmée. Actualise la page avant de réessayer.'
    }
  } finally { busy.value = false }
}
</script>

<template>
  <div class="actions">
    <button v-if="event.status !== 'CANCELLED'" class="primary" @click="open('edit')">Modifier</button>
    <button v-if="event.status !== 'CANCELLED' && Date.parse(event.startAt) > Date.now()" @click="open('cancel')">Annuler l’événement</button>
    <button class="danger" @click="open('delete')">Supprimer</button>
  </div>
  <dialog ref="dialog" aria-labelledby="action-title" @cancel="busy && $event.preventDefault()">
    <form @submit.prevent="submit" @input="error = ''">
      <h2 id="action-title">{{ mode === 'edit' ? 'Modifier l’événement' : mode === 'cancel' ? 'Annuler cet événement ?' : 'Supprimer définitivement ?' }}</h2>
      <fieldset v-if="mode === 'edit'" :disabled="busy">
        <p v-if="auth.user?.role === 'ORGANIZER' && event.status !== 'PENDING'">
          Après modification, cet événement devra être validé à nouveau avant sa publication.
        </p>
        <label>Titre<input v-model="form.title" minlength="3" maxlength="255" required></label>
        <label>Description<textarea v-model="form.description" maxlength="5000" rows="3" required></textarea></label>
        <label>Lieu<input v-model="form.location" maxlength="255" required></label>
        <div class="pair">
          <label>Début (Paris)<input v-model="form.startAt" type="datetime-local" required></label>
          <label>Fin (Paris)<input v-model="form.endAt" type="datetime-local" required></label>
          <label>Capacité · {{ event.registrationsCount }} inscrits<input v-model.number="form.capacity" type="number" :min="Math.max(1,event.registrationsCount)" required></label>
          <label>Tarif<select v-model="form.paid"><option :value="false">Gratuit</option><option :value="true">Payant</option></select></label>
        </div>
        <label v-if="form.paid">Prix en euros<input v-model.number="form.price" type="number" min="0" step="0.01" required></label>
      </fieldset>
      <template v-else>
        <strong>{{ event.title }}</strong>
        <p v-if="mode === 'cancel'">L’événement disparaîtra de l’agenda public. Les inscrits le verront comme annulé dans leurs inscriptions.</p>
        <p v-else>L’événement et toutes ses inscriptions ({{ event.registrationsCount }}) seront supprimés. Cette action est irréversible.</p>
      </template>
      <p v-if="error" role="alert">{{ error }}</p>
      <div class="actions">
        <button type="button" :disabled="busy" @click="dialog?.close()">Retour</button>
        <button :disabled="busy" :class="mode === 'edit' ? 'primary' : 'danger'">
          {{ busy ? 'En cours…' : mode === 'edit' ? 'Enregistrer' : mode === 'cancel' ? 'Confirmer l’annulation' : 'Supprimer définitivement' }}
        </button>
      </div>
    </form>
  </dialog>
</template>

<style scoped>
.actions{display:flex;flex-wrap:wrap;gap:.7rem;margin:1.2rem 0}
button{color:#155d4c;background:white;border:1px solid #8da99e;padding:.7rem 1rem;border-radius:9px;cursor:pointer;font:inherit;font-weight:600}
.primary{background:#155d4c;color:white}
.danger,[role=alert]{color:#972f1e;border-color:#c79187}
button:hover{box-shadow:0 0 0 2px #aac7bc}
button:disabled{opacity:.6;cursor:wait}
dialog{box-sizing:border-box;width:min(650px,94%);max-height:90vh;padding:clamp(1rem,4vw,2rem);border:0;border-radius:18px;color:#153a32;overflow-wrap:anywhere}
dialog::backdrop{background:#0b302973}
h2{font:normal 1.8rem Georgia,serif;margin:0 0 1rem}
fieldset{padding:0;margin:0;border:0;min-width:0}
fieldset p{background:#fff2ce;padding:.8rem;border-radius:8px}
label{display:block;font-weight:600;min-width:0}
input,textarea,select{display:block;box-sizing:border-box;width:100%;min-width:0;border:1px solid #9ab2a9;border-radius:8px;padding:.6rem;font:inherit;font-weight:400;color:inherit;background:white;margin:.25rem 0 .75rem}
.pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 .8rem}
dialog .actions{justify-content:flex-end;margin-bottom:0}
@media(max-width:600px){.pair{grid-template-columns:100%}}
</style>
