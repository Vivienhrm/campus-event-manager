import { createRouter, createWebHistory } from 'vue-router'
import AuthView from '../auth/AuthView.vue'
import HomeView from '../views/HomeView.vue'
import MyRegistrationsView from '../views/MyRegistrationsView.vue'
import OrganizerRequestView from '../views/OrganizerRequestView.vue'

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/admin/evenements', name: 'admin-events', component: () => import('../views/AdminEventsView.vue') },
    { path: '/admin/demandes', name: 'admin-requests', component: () => import('../views/AdminRequestsView.vue') },
    { path: '/mes-evenements/:id', name: 'my-event', component: () => import('../views/MyEventDetailView.vue') },
    { path: '/mes-evenements', name: 'my-events', component: () => import('../views/MyEventsView.vue') },
    { path: '/creer-evenement', name: 'create-event', component: () => import('../views/CreateEventView.vue') },
    { path: '/', name: 'home', component: HomeView },
    { path: '/auth', name: 'auth', component: AuthView },
    { path: '/mes-inscriptions', name: 'my-registrations', component: MyRegistrationsView },
    {
      path: '/devenir-organisateur',
      name: 'organizer-request',
      component: OrganizerRequestView,
    },
  ],
})
