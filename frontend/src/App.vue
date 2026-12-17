<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterView } from 'vue-router'
import { useAuthStore } from './stores/auth'

const auth = useAuthStore()
const ready = ref(false)
const errorMessage = ref('')

onMounted(async () => {
  try {
    await auth.restoreSession()
  } catch {
    errorMessage.value = 'Impossible de récupérer ta session.'
  } finally {
    ready.value = true
  }
})
</script>

<template>
  <p v-if="!ready">Chargement...</p>

  <template v-else>
    <p v-if="errorMessage">{{ errorMessage }}</p>
    <RouterView />
  </template>
</template>