<script setup lang="ts">
const services = [
  { label: 'Websites', content: 'I build fast marketing sites and portfolios with a content editor so your team can publish without touching code.' },
  { label: 'Web applications', content: 'I turn product sketches into working applications, from the first interactive prototype to the API and database behind it.' },
  { label: 'AI integration', content: 'I connect language models to existing software and build tests around the tasks your team needs them to handle.' }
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
