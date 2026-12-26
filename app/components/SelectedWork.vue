<script setup lang="ts">
const list = ref(false)
const gritAndTide = [
  { src: '/work/grit-and-tide/01-splash.webp', width: 899, height: 1100, alt: 'Grit & Tide splash screen with the wave logo over a dim shop wall of skateboard decks' },
  { src: '/work/grit-and-tide/02-hero.webp', width: 901, height: 1100, alt: 'Home page hero reading “Built for the break and the concrete.” over a wall of decks and a clothing rail' },
  { src: '/work/grit-and-tide/03-new-in.webp', width: 896, height: 1100, alt: '“Unpacked this week” section showing new arrivals as a fanned hand of product cards' },
  { src: '/work/grit-and-tide/04-inside.webp', width: 897, height: 1100, alt: '“One long room, full rails” section with photos of the shop’s shelves, caps and jackets' },
  { src: '/work/grit-and-tide/05-lookbook.webp', width: 895, height: 1100, alt: 'Lookbook titled “Coastal, worn hard” opening on a model in a white tee and dark trousers' },
  { src: '/work/grit-and-tide/06-lookbook-rail.webp', width: 894, height: 1100, alt: 'Lookbook scrolled sideways to two tees hanging on a sunlit wall' },
  { src: '/work/grit-and-tide/07-lookbook-look.webp', width: 895, height: 1100, alt: 'Lookbook further along, with a green cap by the sea and a skater in a brown jacket' },
  { src: '/work/grit-and-tide/08-board-and-swell.webp', width: 898, height: 1100, alt: 'Board and swell section quoting “Come for the deck. Stay for the swell.” over surfboards at dusk' },
  { src: '/work/grit-and-tide/09-board-and-swell-to-visit.webp', width: 1648, height: 1100, alt: 'Wide view of the board and swell quote scrolling into the “Find us in Port Morrow” section' },
  { src: '/work/grit-and-tide/10-visit.webp', width: 1648, height: 1100, alt: 'Visit section listing two shop locations with opening hours and a photo of the storefront' },
  { src: '/work/grit-and-tide/11-shop.webp', width: 897, height: 1100, alt: 'Shop page titled “Everything on the rails” with brand and category filters above a product grid' },
  { src: '/work/grit-and-tide/12-shop-grid.webp', width: 892, height: 1100, alt: 'Shop product grid of shoes, tees, hoodies, jackets, a cap and a backpack with prices' }
]
// Each slide also has a sharper "-large" copy that only the lightbox loads.
const largeSrc = (src: string) => src.replace(/\.webp$/, '-large.webp')
const lightboxOpen = ref(false)
const lightboxIndex = ref(0)
const lightbox = useTemplateRef('lightbox')
function openLightbox(index: number) {
  lightboxIndex.value = index
  lightboxOpen.value = true
}
// Arrow keys move between slides wherever focus sits while the lightbox is open.
// The carousel handles them itself when it has focus, so skip handled keys.
function onLightboxKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return
  const api = lightbox.value?.emblaApi
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    api?.scrollPrev()
  } else if (event.key === 'ArrowRight') {
    event.preventDefault()
    api?.scrollNext()
  }
}
watch(lightboxOpen, (open) => {
  if (open) window.addEventListener('keydown', onLightboxKeydown)
  else window.removeEventListener('keydown', onLightboxKeydown)
})
onBeforeUnmount(() => window.removeEventListener('keydown', onLightboxKeydown))
const projects = [
  {
    name: 'Production Ready Go',
    art: '/book.svg',
    type: 'Book',
    stack: ['Go', 'Testing'],
    description: 'My book on writing Go that holds up once it ships. The full text is on GitHub.',
    link: 'https://github.com/seanrobmerriam/Production-Ready-Go'
  },
  {
    name: 'gowasm',
    art: '/wasm.svg',
    type: 'Open source framework',
    stack: ['Go', 'WebAssembly'],
    description: 'A frontend framework for writing browser apps in Go and compiling them to WebAssembly. It has reactive state, component reconciliation, routing, server-side rendering and a command-line toolchain.',
    link: 'https://github.com/seanrobmerriam/gowasm'
  }
]
</script>

<template>
  <section
    id="work"
    class="block-section"
  >
    <header class="mb-8 flex justify-between items-center">
      <h2>Selected work</h2>
      <UFieldGroup
        aria-label="Work layout"
        class="rounded-lg border-2 border-ink overflow-hidden"
      >
        <UButton
          v-for="mode in ['Grid', 'List']"
          :key="mode"
          :aria-label="mode + ' view'"
          :aria-pressed="list === (mode === 'List')"
          :icon="mode === 'List' ? 'i-lucide-list' : 'i-lucide-layout-grid'"
          variant="ghost"
          class="p-2 text-default hover:bg-sun/50 aria-pressed:bg-sun rounded-none"
          size="xl"
          @click="list = mode === 'List'"
        />
      </UFieldGroup>
    </header>
    <figure class="mb-16">
      <UCarousel
        v-slot="{ item, index }"
        :items="gritAndTide"
        arrows
        dots
        :prev="{ color: 'neutral', variant: 'outline' }"
        :next="{ color: 'neutral', variant: 'outline' }"
        :ui="{ item: 'basis-auto' }"
        aria-label="Grit & Tide screenshots"
      >
        <button
          type="button"
          class="block rounded-xl cursor-zoom-in outline-primary focus-visible:outline-3 focus-visible:outline-offset-2"
          :aria-label="'View larger: ' + item.alt"
          @click="openLightbox(index)"
        >
          <img
            :src="item.src"
            alt=""
            :width="item.width"
            :height="item.height"
            loading="lazy"
            decoding="async"
            class="h-80 sm:h-[28rem] w-auto rounded-xl border-2 border-ink"
          >
        </button>
      </UCarousel>
      <figcaption class="mt-12 text-lg">
        <strong>Grit &amp; Tide</strong>, a site for an independent skate and surf shop
      </figcaption>
    </figure>
    <UModal
      v-model:open="lightboxOpen"
      fullscreen
      title="Grit & Tide"
      :description="`Screenshot ${lightboxIndex + 1} of ${gritAndTide.length}`"
      :ui="{ body: 'flex flex-col justify-center gap-4 sm:p-6' }"
    >
      <template #body>
        <UCarousel
          ref="lightbox"
          v-slot="{ item }"
          :items="gritAndTide"
          :start-index="lightboxIndex"
          arrows
          :prev="{ color: 'neutral', variant: 'outline' }"
          :next="{ color: 'neutral', variant: 'outline' }"
          :ui="{ container: 'items-center', item: 'flex justify-center' }"
          class="sm:mx-14"
          aria-label="Grit & Tide screenshots, enlarged"
          @select="lightboxIndex = $event"
        >
          <img
            :src="largeSrc(item.src)"
            :alt="item.alt"
            :width="item.width"
            :height="item.height"
            loading="lazy"
            decoding="async"
            class="max-h-[calc(100dvh-12rem)] w-auto max-w-full object-contain rounded-xl border-2 border-ink"
          >
        </UCarousel>
        <p
          class="text-center text-muted"
          aria-live="polite"
        >
          {{ gritAndTide[lightboxIndex]?.alt }}
        </p>
      </template>
    </UModal>
    <ul :class="list ? 'divide-y divide-ink' : 'grid gap-7 md:grid-cols-2'">
      <li
        v-for="project in projects"
        :key="project.name"
      >
        <UModal
          :title="project.name"
          :description="project.type"
          :ui="{ content: 'border-2 border-ink rounded-2xl', title: 'text-2xl font-bold' }"
        >
          <button
            class="group w-full text-left cursor-pointer"
            :class="{ 'flex items-center gap-5 py-5': list }"
          >
            <img
              :src="project.art"
              alt=""
              class="rounded-xl border-2 border-ink transition group-hover:-translate-y-1 shadow-[3px_3px_var(--color-ink)]"
              :class="list ? 'w-20' : 'w-full'"
            >
            <span
              class="flex items-center justify-between grow gap-2 text-2xl font-bold tracking-tight"
              :class="{ 'mt-5': !list }"
            >
              {{ project.name }}
              <UIcon name="i-lucide-arrow-up-right" />
            </span>
            <span
              class="text-muted"
              :class="{ 'hidden sm:block': list }"
            >{{ project.type }}</span>
          </button>
          <template #body>
            <img
              :src="project.art"
              alt=""
              class="w-full rounded-xl"
            >
            <p class="my-5 text-lg">
              {{ project.description }}
            </p>
            <UBadge
              v-for="tool in project.stack"
              :key="tool"
              color="neutral"
              class="mr-2"
            >
              {{ tool }}
            </UBadge>
            <UButton
              :to="project.link"
              target="_blank"
              class="press mt-6 w-fit"
              icon="i-simple-icons-github"
              trailing-icon="i-lucide-arrow-up-right"
            >
              View on GitHub
            </UButton>
          </template>
        </UModal>
      </li>
    </ul>
  </section>
</template>
