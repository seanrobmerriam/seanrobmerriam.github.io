<script setup lang="ts">
const services = [
  { label: 'Test-driven development', content: 'I help teams make writing the test first a habit. We start from the code you already have, untested corners included, and work toward a suite that runs fast and that people trust.' },
  { label: 'Backend systems', content: 'I design and build services in Go, Erlang/OTP and Rust for work where correctness matters, and every piece comes with the tests that show it works.' },
  { label: 'Property-based testing', content: 'I add properties and generators to your test suite, with PropEr for Erlang or rapid for Go, so the tests find the edge cases nobody thought to write down.' }
]
</script>

<template>
  <section
    id="services"
    class="block-section grid gap-6 md:grid-cols-2"
  >
    <h2>Services</h2>
    <UAccordion
      :items="services"
      :ui="{ trigger: 'text-xl font-bold cursor-pointer', body: 'text-base text-default' }"
    />
  </section>
</template>
