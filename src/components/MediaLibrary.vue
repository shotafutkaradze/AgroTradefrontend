<script setup>
import { computed, nextTick, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import { Trash2 } from 'lucide-vue-next'
import ConfirmModal from './ConfirmModal.vue'
import NumberedPagination from './NumberedPagination.vue'

const props = defineProps({ endpoint: String, headers: Object })
const emit = defineEmits(['removed'])
const photos = ref([])
const selected = ref([])
const pending = ref([])
const busy = ref(false)
const message = ref('')
const error = ref('')
const query = ref('')
const filter = ref('all')
const sort = ref('recent')
const page = ref(1)
const grid = ref(null)
const columns = ref(1)
const size = computed(() => Math.ceil(24 / columns.value) * columns.value)
let observer
function measureGrid() {
  const tracks = getComputedStyle(grid.value).gridTemplateColumns
  const count = tracks === 'none' ? 1 : tracks.split(' ').length
  if (columns.value !== count) {
    const start = (page.value - 1) * size.value
    columns.value = count
    page.value = Math.floor(start / size.value) + 1
  }
}
const labels = { product: 'პროდუქტი', category: 'კატეგორია', order: 'შეკვეთა' }
function bytes(n) {
  const unit = n >= 1048576 ? 2 : n >= 1024 ? 1 : 0
  return (n / 1024 ** unit).toLocaleString('ka-GE', { maximumFractionDigits: 2 }) + ' ' + ['B','KB','MB'][unit]
}
const total = computed(() => bytes(photos.value.reduce((n,p) => n + p.bytes, 0)))
const results = computed(() => {
  const term = query.value.trim().toLowerCase()
  return photos.value.filter(p =>
    (filter.value === 'all' || Boolean(p.uses.length) === (filter.value === 'used')) &&
    [p.key, ...p.uses.map(u => u.name)].some(name => name.toLowerCase().includes(term))
  ).sort((a,b) => sort.value === 'recent' ? b.modified.localeCompare(a.modified)
    : sort.value === 'large' ? b.bytes - a.bytes : a.bytes - b.bytes)
})
const visible = computed(() => results.value.slice((page.value - 1) * size.value, page.value * size.value))
watch([filter, query, sort], () => { page.value = 1; selected.value = [] })
const warning = computed(() => {
  const uses = pending.value.flatMap(p => p.uses)
  const counts = Object.entries(labels).map(([kind,label]) => {
    const ids = uses.filter(u => u.kind === kind).map(u => kind === 'order' ? u.name : u.id)
    return new Set(ids).size + ' ' + label
  })
  return pending.value.length + ' ფოტო სამუდამოდ წაიშლება სერვერიდან. ' +
    (uses.length ? 'ფოტოები მოიხსნება შემდეგი ჩანაწერებიდან — ' + counts.join(', ') + '. ' : '') +
    'ჩანაწერები შენარჩუნდება. ფოტოების აღდგენა შეუძლებელია.'
})
async function load() {
  busy.value = true
  error.value = ''
  selected.value = []
  try {
    const response = await fetch(props.endpoint, { headers: props.headers, cache: 'no-store' })
    if (!response.ok) throw Error()
    photos.value = await response.json()
    page.value = Math.min(page.value, Math.max(1, Math.ceil(results.value.length / size.value)))
  } catch {
    photos.value = []
    error.value = 'მედიათეკა ვერ ჩაიტვირთა. სცადეთ განახლება.'
  } finally { busy.value = false }
}
async function remove() {
  if (busy.value || !pending.value.length) return
  busy.value = true
  message.value = ''
  const batch = pending.value
  try {
    const response = await fetch(props.endpoint + '/delete', {
      method: 'POST', headers: { ...props.headers, 'Content-Type':'application/json' },
      body: JSON.stringify(batch.map(({ key, version }) => ({ key, version })))
    })
    if (response.status === 503) {
      const { reason, key } = await response.json()
      const detail = {
        access: 'სერვერს ფაილის წაშლის უფლება არ აქვს. შეამოწმეთ ატვირთვის საქაღალდის უფლებები.',
        locked: 'ფაილს სხვა პროცესი იყენებს. სცადეთ ხელახლა.',
        storage: 'სერვერზე ფაილის გადატანა ვერ მოხერხდა. შეამოწმეთ საცავი.'
      }
      message.value = (detail[reason] || 'წაშლა ვერ მოხერხდა.') + ' ' + (key || '') + ' ჩანაწერები არ შეცვლილა.'
      return
    }
    if (response.status === 409) {
      message.value = 'ფოტო ან მისი გამოყენება შეიცვალა. გადაამოწმეთ განახლებული სია და თავიდან აირჩიეთ.'
      return
    }
    if (!response.ok) throw Error()
    const { deleted, failed } = await response.json()
    message.value = 'წაიშალა ' + deleted + ' ფოტო.' + (failed.length
      ? ' ჩანაწერებიდან მოიხსნა, თუმცა სერვერიდან ვერ წაიშალა ' + failed.length + ' ფოტო. სცადეთ ხელახლა.' : '')
    emit('removed', batch.map(p => p.key))
  } catch {
    message.value = 'წაშლა ვერ დადასტურდა. გადაამოწმეთ სია.'
  } finally {
    pending.value = []
    await load()
    await nextTick()
    grid.value?.closest('.library')?.scrollIntoView({ block: 'start' })
  }
}
onMounted(() => {
  measureGrid()
  observer = new ResizeObserver(measureGrid)
  observer.observe(grid.value)
  load()
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section class="admin-panel library">
    <div class="tools">
      <strong>{{ photos.length }} ფოტო · {{ total }}</strong>
      <button :disabled="busy" @click="message=''; load()">განახლება</button>
      <button class="danger" :disabled="busy || !selected.length" @click="pending = selected.slice()">
        <Trash2 :size="16" /> არჩეულის წაშლა ({{ selected.length }})
      </button>
    </div>
    <div class="tools">
      <input v-model="query" type="search" aria-label="ფოტოს ძებნა" placeholder="ფაილი, პროდუქტი, კატეგორია…" />
      <select v-model="filter" aria-label="გამოყენება">
        <option value="all">ყველა ფოტო</option>
        <option value="used">გამოყენებული</option>
        <option value="unused">გამოუყენებელი</option>
      </select>
      <select v-model="sort" aria-label="დალაგება">
        <option value="recent">ჯერ ახალი</option>
        <option value="large">ჯერ დიდი</option>
        <option value="small">ჯერ პატარა</option>
      </select>
    </div>
    <p v-if="message" role="status">{{ message }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-else-if="busy">მიმდინარეობს დამუშავება…</p>
    <p v-else-if="!results.length">ფოტო ვერ მოიძებნა</p>
    <p v-if="selected.length === 100">ერთ ჯერზე შესაძლებელია 100 ფოტოს წაშლა.</p>
    <div ref="grid" class="images">
      <article v-for="photo in visible" :key="photo.key" :class="{chosen:selected.includes(photo)}">
        <a :href="photo.url" target="_blank" rel="noopener">
          <img :src="photo.url" :alt="photo.key" loading="lazy" />
        </a>
        <label>
          <input v-model="selected" type="checkbox" :value="photo" :disabled="busy || (selected.length >= 100 && !selected.includes(photo))" />
          {{ bytes(photo.bytes) }}
        </label>
        <small :title="photo.key">{{ photo.key.split('/').pop() }}</small>
        <details v-if="photo.uses.length">
          <summary>გამოყენება ({{ photo.uses.length }})</summary>
          <div v-for="use in photo.uses" :key="use.kind + use.id">{{ labels[use.kind] }} · {{ use.name }}</div>
        </details>
        <span v-else>გამოუყენებელი</span>
        <button class="danger" :disabled="busy" @click="pending=[photo]">წაშლა</button>
      </article>
    </div>
    <NumberedPagination :page="page" :page-count="Math.ceil(results.length / size)" :total="results.length" label="მედიათეკის გვერდები" @change="page=$event" />
    <Teleport to="body">
      <ConfirmModal :open="!!pending.length" title="წავშალოთ ფოტოები?" :description="warning" confirm-text="სამუდამოდ წაშლა" cancel-text="გაუქმება" :loading="busy" @cancel="!busy && (pending=[])" @confirm="remove" />
    </Teleport>
  </section>
</template>

<style scoped>
.library { scroll-margin-top:170px; font-size:13px; color:#174633; }
.tools, label { display:flex; align-items:center; gap:10px; flex-wrap:wrap; }
.tools { margin-bottom:16px; }
.tools strong, .tools input { flex:1; min-width:150px; }
.tools input,select,.tools button,article button { padding:11px; border-radius:9px; border:1px solid #dbe6df; background:white; font:inherit; color:inherit; }
.tools button,article button { display:flex; align-items:center; justify-content:center; gap:6px; font-weight:700; cursor:pointer; }
.library .danger { background:#fff2ee; color:#a63220; border-color:#f4d7ce; }
button:disabled { opacity:.5; cursor:default; }
[role=status], [role=alert] { padding:12px; background:#f3f7f5; border-radius:8px; overflow-wrap:anywhere; }
.images { display:grid; grid-template-columns:repeat(auto-fill,minmax(min(100%,205px),1fr)); gap:14px; }
article { min-width:0; padding:12px; border-radius:14px; border:1px solid #dde7df; display:flex; flex-direction:column; gap:10px; }
.chosen { border-color:#14704a; background:#f4fbf6; }
img { width:100%; height:155px; object-fit:contain; border-radius:9px; background:#f6f8f6; }
summary,label { cursor:pointer; font-weight:700; }
small { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:#627469; }
details { max-height:150px; overflow:auto; overflow-wrap:anywhere; }
details div { margin-top:7px; }
article button { margin-top:auto; }
input[type=checkbox] { width:18px; height:18px; accent-color:#075437; }
</style>