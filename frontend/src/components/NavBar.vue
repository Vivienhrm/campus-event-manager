<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const open = ref(false)
const profile = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const roles = {
  MEMBER: 'Membre',
  ORGANIZER: 'Organisateur',
  ADMIN: 'Administrateur',
  SUPERADMIN: 'Superadministrateur',
}
const role = computed(() => auth.user ? roles[auth.user.role] : 'Invité')

function closeOutside(event: Event) {
  if (event.target instanceof Node && !profile.value?.contains(event.target)) {
    open.value = false
  }
}

function closeMenu() {
  open.value = false
  trigger.value?.focus()
}

function logout() {
  auth.logout()
  closeMenu()
}

onMounted(() => {
  document.addEventListener('pointerdown', closeOutside)
  document.addEventListener('focusin', closeOutside)
})
onUnmounted(() => {
  document.removeEventListener('pointerdown', closeOutside)
  document.removeEventListener('focusin', closeOutside)
})
</script>

<template>
  <header>
    <nav aria-label="Navigation principale">
      <RouterLink class="brand" to="/">
        <svg class="calendar" viewBox="0 0 56 61" aria-hidden="true">
<path fill="#075a48" d="M14 7v4a4.5 4.5 0 0 0 9 0V7h11v4a4.5 4.5 0 0 0 9 0V7.2Q56 9 56 23v4H43q0-5-6-5H22q-8 0-8 8v10q0 8 8 8h15q6 0 6-7h13v5q0 15-15 15H15Q0 61 0 46V22Q0 8 14 7Z"/>
<g fill="#62c997"><rect x="15.5" width="6" height="13" rx="3"/><rect x="35.5" width="6" height="13" rx="3"/></g>
</svg>
        Campus Event Manager
      </RouterLink>
      <div v-if="auth.user" class="shortcuts">
        <RouterLink to="/mes-inscriptions">Mes inscriptions</RouterLink>
        <template v-if="auth.canCreateEvent">
          <RouterLink to="/mes-evenements" :class="{ current: $route.name === 'my-event' }">Mes événements</RouterLink>
          <RouterLink class="create" to="/creer-evenement">Créer un événement</RouterLink>
        </template>
      </div>
      <div id="profile" ref="profile" @keydown.esc="closeMenu">
        <button id="account" ref="trigger" :aria-label="'Compte · ' + role"
          aria-controls="panel" :aria-expanded="open" @click="open = !open">
          {{ role.charAt(0) }}
        </button>
        <div v-show="open" id="panel">
          <p id="identity">
            <span v-if="auth.user">{{ auth.user.firstName }} · </span>{{ role }}
          </p>
          <RouterLink v-if="auth.user?.role === 'ADMIN' || auth.user?.role === 'SUPERADMIN'" to="/admin/evenements" @click="closeMenu">Administration</RouterLink>
          <RouterLink v-if="auth.user?.role === 'MEMBER'" to="/devenir-organisateur" @click="closeMenu">Devenir organisateur</RouterLink>
          <button v-if="auth.user" @click="logout">Se déconnecter</button>
          <template v-else>
            <RouterLink to="/auth">Se connecter</RouterLink>
            <RouterLink to="/auth?mode=register">S’inscrire</RouterLink>
          </template>
        </div>
      </div>
    </nav>
  </header>
</template>

<style scoped>
nav {
  width: min(1120px,91%);
  margin: auto;
  display: flex;
  align-items: center;
  padding: 21px 0;
  gap: 12px;
  flex-wrap: nowrap;
  justify-content: space-between;
}

.brand {
  color: inherit;
  text-decoration: none;
  font-size: 19px;
  font-weight: 750;
  letter-spacing: -.7px;
  display: flex;
  align-items: center;
  gap: 12px;
  line-height: 1.15;
}

.calendar {
  width: 42px;
  height: 46px;
  flex: none;
}

@media(max-width:480px){.brand {
  font-size: 17px;
  gap: 9px;
}
.calendar {
  width: 34px;
  height: 37px;
}
}
#profile {
  position: relative;
}

#account {
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: #326b20;
  color: white;
  font: 500 22px system-ui;
  padding: 0;
  display: grid;
  place-items: center;
}

#account:hover,#account[aria-expanded=true] {
  text-decoration: none;
  box-shadow: 0 0 0 4px #dce8d6;
}

#panel {
  position: absolute;
  right: 0;
  top: 56px;
  z-index: 5;
  width: min(270px,90vw);
  border: 1px solid #d5dad1;
  border-radius: 18px;
  background: white;
  padding: 16px;
  box-shadow: 0 12px 40px #13382d24;
}

#identity {
  padding: 0 6px 12px;
  border-bottom: 1px solid #dde4de;
  color: #153a32;
  font-weight: 650;
}


header {
  border-bottom: 1px solid #d5dad1;
}

#identity {
  margin: 0 0 8px;
  overflow-wrap: anywhere;
}

#panel a,#panel button {
  display: block;
  width: 100%;
  padding: 11px 12px;
  border: 0;
  background: white;
  color: #115c49;
  text-decoration: none;
  text-align: center;
  border-radius: 8px;
  font: inherit;
  font-weight: 600;
  box-sizing: border-box;
}

#panel a:first-of-type {
  background: #115c49;
  color: white;
}

button {
  border: none;
  cursor: pointer;
}

#panel a:hover,#panel button:hover {
  text-decoration: underline;
}


.shortcuts {
  display: flex;
  align-items: center;
  gap: clamp(14px, 2vw, 30px);
  margin: 0 12px 0 auto;
}
.shortcuts a {
  color: #155d4c;
  text-decoration: none;
  font: 600 15px/1.35 system-ui, sans-serif;
  padding: 11px 0;
  text-align: center;
}
.shortcuts a:hover, .shortcuts .router-link-active, .shortcuts .current {
  text-decoration: underline;
  text-underline-offset: 5px;
}
.shortcuts .create {
  background: #115c49;
  color: white;
  border-radius: 9px;
  padding: 11px 16px;
}
.shortcuts .create:hover { background: #093e33; }
#account { border: 0; }
#panel { box-sizing: border-box; }

@media (max-width: 990px) {
  nav { flex-wrap: wrap; padding: 15px 0; }
  .brand { max-width: calc(100% - 58px); }
  .shortcuts {
    order: 3;
    width: 100%;
    margin: 0;
    justify-content: center;
    border-top: 1px solid #d5dad1;
    padding-top: 10px;
  }
}
@media (max-width: 560px) {
  .shortcuts { gap: 5px 16px; flex-wrap: wrap; }
  .shortcuts a { font-size: 14px; padding: 8px 0; }
  .shortcuts .create { flex-basis: 100%; }
}
</style>
