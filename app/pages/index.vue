<script setup lang="ts">
const { portfolio } = useAppConfig()
const copied = ref(false)
const failed = ref(false)
async function copyEmail() {
  try {
    await navigator.clipboard.writeText(portfolio.email)
    copied.value = true
    failed.value = false
    setTimeout(() => {
      copied.value = false
    }, 2500)
  } catch {
    failed.value = true
  }
}
</script>

<template>
  <article>
    <PortfolioHero />
    <UContainer>
      <SelectedWork />
      <LatestPosts />
      <section
        id="about"
        class="block-section grid gap-6 md:grid-cols-2"
      >
        <h2>About me</h2>
        <p class="text-xl leading-relaxed">
          I’m Sean Merriam. I like working on both sides of the browser, from the database query that makes a search fast to the keyboard shortcut that makes it feel fast. Lately I’ve been building tools that put language models to work on everyday coding tasks.
        </p>
      </section>
      <PortfolioServices />
      <section
        id="contact"
        class="block-section text-center"
      >
        <h2>Let’s talk</h2>
        <p class="my-6 text-lg">
          Tell me about your project, your timeline and where you could use a hand.
        </p>
        <address class="flex flex-wrap justify-center items-center gap-4 not-italic">
          <UButton
            :to="'mailto:' + portfolio.email"
            class="press"
            trailing-icon="i-lucide-arrow-up-right"
          >
            {{ portfolio.email }}
          </UButton>
          <UButton
            variant="ghost"
            color="neutral"
            :icon="copied ? 'i-lucide-check' : 'i-lucide-copy'"
            @click="copyEmail"
          >
            <span aria-live="polite">{{ copied ? 'Copied' : 'Copy email' }}</span>
          </UButton>
        </address>
        <p
          v-if="failed"
          role="alert"
        >
          Copy manually from {{ portfolio.email }}
        </p>
      </section>
    </UContainer>
  </article>
</template>
