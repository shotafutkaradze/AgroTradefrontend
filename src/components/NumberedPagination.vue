<script setup>
defineProps({
  page: { type: Number, required: true },
  pageCount: { type: Number, required: true },
  total: Number,
  label: { type: String, required: true },
  disabled: Boolean
})

const emit = defineEmits(['change'])
</script>

<template>
  <div v-if="total !== undefined || pageCount > 1" class="admin-pagination">
    <span v-if="total !== undefined">სულ {{ total.toLocaleString() }} ჩანაწერი</span>
    <nav v-if="pageCount > 1" :aria-label="label">
      <button
        v-for="number in pageCount"
        :key="number"
        type="button"
        :aria-current="number === page ? 'page' : undefined"
        :aria-label="`გვერდი ${number}`"
        :disabled="disabled"
        @click="number !== page && emit('change', number)"
      >
        {{ number }}
      </button>
    </nav>
  </div>
</template>
