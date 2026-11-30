export default defineAppConfig({
  global: {
    picture: {
      dark: '/sean-merriam.png',
      light: '/sean-merriam.png',
      alt: 'Sean Merriam’s GitHub avatar'
    }
  },
  ui: {
    colors: {
      primary: 'blue',
      neutral: 'neutral'
    },
    pageCard: {
      slots: {
        title: 'font-display'
      }
    },
    blogPost: {
      slots: {
        title: 'font-display'
      }
    },
    prose: {
      h2: {
        slots: {
          base: 'text-5xl wrap-anywhere [&>a>code]:text-[2.5rem]/tight'
        }
      }
    },
    pageHero: {
      slots: {
        container: 'py-18 sm:py-24 lg:py-32',
        title: 'mx-auto max-w-4xl text-pretty text-6xl wrap-anywhere sm:text-7xl lg:text-8xl',
        description: 'mt-2 text-md mx-auto max-w-2xl text-pretty sm:text-md text-muted'
      }
    }
  },
  footer: {
    credits: `© ${new Date().getFullYear()} Sean Merriam`,
    links: [{
      'icon': 'i-simple-icons-github',
      'to': 'https://github.com/seanrobmerriam',
      'target': '_blank',
      'aria-label': 'Sean Merriam on GitHub'
    }, {
      'icon': 'i-simple-icons-x',
      'to': 'https://x.com/seanrobmerriam',
      'target': '_blank',
      'aria-label': 'Sean Merriam on X'
    }, {
      'icon': 'i-simple-icons-linkedin',
      'to': 'https://linkedin.com/in/seanrobmerriam',
      'target': '_blank',
      'aria-label': 'Sean Merriam on LinkedIn'
    }]
  }
})
