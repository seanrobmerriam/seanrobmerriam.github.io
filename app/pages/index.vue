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
      <CurrentProjects />
      <RecentWork />
      <section
        id="about"
        class="block-section grid gap-6 md:grid-cols-2"
      >
        <h2>About me</h2>
        <div class="grid gap-5 text-xl leading-relaxed">
          <p>
            I’m Sean Merriam, a staff systems engineer on California’s Central Coast. My day job is core banking infrastructure, where a small bug can put real money in the wrong place, so I write the test first.
          </p>
          <p>
            I work mostly in Go, Erlang/OTP, Rust and WebAssembly. Property-based testing is my favorite tool: instead of a handful of examples, it throws thousands of odd inputs at the code and shrinks any failure down to the smallest case that breaks it.
          </p>
          <p>
            Outside the day job, I run an independent TDD consulting practice and wrote the book <ULink
              to="https://github.com/seanrobmerriam/Production-Ready-Go"
              target="_blank"
              class="font-bold underline underline-offset-4 text-default"
            >Production Ready Go</ULink>.
          </p>
        </div>
      </section>
      <PortfolioServices />
      <section
        id="contact"
        class="block-section text-center"
      >
        <h2>Let’s talk</h2>
        <p class="my-6 text-lg">
          Tell me about your codebase, your team and what makes changing it hard right now. Email is the best way to reach me.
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
          <UButton
            variant="ghost"
            color="neutral"
            :to="portfolio.github"
            target="_blank"
            icon="i-simple-icons-github"
          >
            GitHub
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
