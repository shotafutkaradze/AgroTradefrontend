<script setup>
import { computed, ref, useId, watch } from 'vue'
import NumberedPagination from './NumberedPagination.vue'

const props = defineProps({
  photos: { type: Array, required: true },
  selected: { type: Array, required: true },
  full: Boolean
})
const emit = defineEmits(['select'])

const pageSize = 24
const titleId = useId()
const dialog = ref(null)
const results = ref(null)
const isOpen = ref(false)
const search = ref('')
const page = ref(1)
const filteredPhotos = computed(() => {
  const query = search.value.trim().toLowerCase()
  return props.photos.filter(photo => photo.names.some(name => name.toLowerCase().includes(query)))
})
const pageCount = computed(() => Math.ceil(filteredPhotos.value.length / pageSize))
const visiblePhotos = computed(() => filteredPhotos.value.slice((page.value - 1) * pageSize, page.value * pageSize))

function setPage(number) {
  page.value = number
  if (results.value) results.value.scrollTop = 0
}

watch(search, () => setPage(1))
watch(pageCount, count => {
  if (page.value > count) setPage(Math.max(1, count))
})

function openPicker() {
  search.value = ''
  setPage(1)
  isOpen.value = true
  dialog.value.showModal()
}

function selectPhoto(url) {
  emit('select', url)
  dialog.value.close()
}
</script>

<template>
  <button class="existing-photo-picker" type="button" aria-haspopup="dialog" @click="openPicker">
    არსებული ფოტოს არჩევა
  </button>
  <Teleport to="body">
    <dialog
      ref="dialog"
      class="existing-photo-dialog"
      :aria-labelledby="titleId"
      @close="isOpen = false"
    >
      <header>
        <h2 :id="titleId">არსებული ფოტოს არჩევა</h2>
        <button type="button" @click="dialog.close()">დახურვა</button>
      </header>
      <label v-if="photos.length" class="existing-photo-search">
        <span>ძებნა პროდუქტის ან კატეგორიის სახელით</span>
        <input v-model="search" type="search" autofocus>
      </label>
      <p v-if="full">დამატებულია მაქსიმუმ 5 ფოტო. ახლის ასარჩევად მოხსენი რომელიმე ფოტო.</p>
      <div v-if="isOpen" ref="results" class="existing-photo-results">
        <p v-if="!filteredPhotos.length">
          {{ photos.length ? 'ფოტო ვერ მოიძებნა.' : 'არსებული ფოტოები ჯერ არ არის.' }}
        </p>
        <div v-else class="existing-photo-grid">
          <button
            v-for="photo in visiblePhotos"
            :key="photo.url"
            type="button"
            :disabled="full || selected.includes(photo.url)"
            :title="photo.names.join(', ')"
            @click="selectPhoto(photo.url)"
          >
            <img :src="photo.url" alt="" loading="lazy">
            <span>{{ photo.names[0] }}</span>
            <small v-if="selected.includes(photo.url)">არჩეულია</small>
          </button>
        </div>
        <NumberedPagination
          :page="page"
          :page-count="pageCount"
          :total="filteredPhotos.length"
          label="ფოტოების გვერდები"
          @change="setPage"
        />
      </div>
    </dialog>
  </Teleport>
</template>
