import { describe, it, expect } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import App from '../App.vue'
import AuthView from '../auth/AuthView.vue'

describe('App', () => {
  it('shows the login page by default', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', component: AuthView }],
    })
    router.push('/')
    await router.isReady()

    const wrapper = mount(App, { global: { plugins: [router] } })
    await flushPromises()

    expect(wrapper.text()).toContain('Connexion')
  })
})
