<script setup lang="ts">
const { data: page } = await useAsyncData('index', () => {
  return queryCollection('index').first()
})
if (!page.value) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Page not found',
    fatal: true
  })
}

const { data: recentPosts } = await useAsyncData('recent-posts', () =>
  queryCollection('blog').order('date', 'DESC').limit(2).all()
)

useSeoMeta({
  title: page.value?.seo.title || page.value?.title,
  ogTitle: page.value?.seo.title || page.value?.title,
  description: page.value?.seo.description || page.value?.description,
  ogDescription: page.value?.seo.description || page.value?.description
})
defineOgImage('Portfolio', {
  title: page.value.seo.title || page.value.title,
  description: page.value.seo.description || page.value.description
})
</script>

<template>
  <UPage v-if="page">
    <LandingHero :page />
    <UPageSection
      :ui="{
        container: 'pt-0!'
      }"
    >
      <LandingAbout :page />
    </UPageSection>
    <LandingRecentWork />
    <UPageSection
      v-if="recentPosts?.length"
      title="Recent Posts"
      :ui="{
        container: 'pt-0! sm:gap-6 lg:gap-8',
        title: 'text-left text-[2.5rem]/tight lg:text-4xl font-bold'
      }"
    >
      <UBlogPosts class="sm:grid-cols-2 lg:grid-cols-2">
        <UBlogPost
          v-for="post in recentPosts"
          :key="post.path"
          :to="post.path"
          v-bind="post"
        />
      </UBlogPosts>
    </UPageSection>
    <ProjectList title="Recent Projects" />
  </UPage>
</template>
