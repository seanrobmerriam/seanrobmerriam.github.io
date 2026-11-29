import type { NavigationMenuItem } from '@nuxt/ui'

export const navLinks: NavigationMenuItem[] = [{
  label: 'Home',
  icon: 'i-lucide-home',
  to: '/'
}, {
  label: 'About',
  icon: 'i-lucide-user',
  to: '/about'
}, {
  label: 'Projects',
  icon: 'i-lucide-briefcase',
  to: '/projects'
}, {
  label: 'Services',
  icon: 'i-lucide-wrench',
  to: '/services'
}, {
  label: 'Writing',
  icon: 'i-lucide-file-text',
  to: '/writing'
}]
