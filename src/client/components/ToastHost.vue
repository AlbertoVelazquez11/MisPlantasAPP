<script setup lang="ts">
import { useToast } from '../composables/useToast';

const { toasts, dismiss } = useToast();
</script>

<template>
  <div class="toast-container" role="status" aria-live="polite">
    <div
      v-for="t in toasts"
      :key="t.id"
      class="toast"
      :class="t.kind"
      @click="dismiss(t.id)"
    >
      <span aria-hidden="true">{{ t.kind === 'success' ? '✓' : t.kind === 'error' ? '⚠️' : 'ℹ️' }}</span>
      <span>{{ t.message }}</span>
      <button v-if="t.action" class="btn btn-sm toast__action" type="button" @click.stop="t.action.run()">
        {{ t.action.label }}
      </button>
    </div>
  </div>
</template>
