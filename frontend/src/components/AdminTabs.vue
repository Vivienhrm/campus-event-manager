<template>
  <nav aria-label="Administration">
    <RouterLink to="/admin/evenements">Événements</RouterLink>
    <RouterLink to="/admin/demandes">Demandes organisateurs</RouterLink>
  </nav>
</template>

<style scoped>
nav {display:flex;flex-wrap:wrap;gap:.5rem 1.5rem;margin-top:1.6rem;border-bottom:1px solid #cad7cf}
a {padding:.6rem 0;color:#446359;text-decoration:none;font-weight:650;border-bottom:3px solid transparent}
a:hover,a.router-link-active {color:#115c49;border-color:#115c49}
</style>
