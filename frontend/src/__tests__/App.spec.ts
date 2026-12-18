import { createPinia } from 'pinia'
import { describe, it, expect } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import App from '../App.vue'
import AuthView from '../auth/AuthView.vue'

describe('App', () => {
  it('shows the login form on the auth route', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/auth', component: AuthView }],
    })
    router.push('/auth')
    await router.isReady()

    const wrapper = mount(App, { global: { plugins: [createPinia(), router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('Connexion')
  })
})
