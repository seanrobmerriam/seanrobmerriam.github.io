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
    pageHero: {
      slots: {
        container: 'py-18 sm:py-24 lg:py-32',
        title: 'mx-auto max-w-xl text-pretty text-3xl sm:text-4xl lg:text-5xl',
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
    }]
  }
})
