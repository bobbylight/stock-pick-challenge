<template>
  <div class="notable-moves">
    <ul v-if="notableMovesUp.length || notableMovesDown.length">
      <li
        v-for="moveUp in notableMovesUp"
        :key="'move-up-' + moveUp.ticker"
      >
        <span class="emphasized ticker">{{ moveUp.ticker }}</span> has been going up the past
        <span class="emphasized">{{ moveUp.dayCount }} trading days</span>
        for a total of <span :class="getAmountDeltaClass(moveUp.percentage)">{{ $filters.percentage(moveUp.percentage) }}</span>
      </li>

      <li
        v-for="moveDown in notableMovesDown"
        :key="'move-down-' + moveDown.ticker"
      >
        <span class="emphasized ticker">{{ moveDown.ticker }}</span> has been going down the past
        <span class="emphasized">{{ moveDown.dayCount }} trading days</span>
        for a total of <span :class="getAmountDeltaClass(moveDown.percentage)">{{ $filters.percentage(moveDown.percentage) }}</span>
      </li>
    </ul>

    <span
      class="no-movers"
      v-else
    >
      Nothing momentous to report!
    </span>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useStore } from './store'
import { getPrimaryDeltaClass } from './utils'

const store = useStore()

const props = defineProps({
  portfolioName: {
    type: String,
    required: true,
  },
  userData: {
    type: Object,
    required: true,
  },
})

const MINIMUM_MOVE_COUNT = 3

/**
 * Returns the ticker's current streak of consecutive daily closes moving in one direction,
 * or null if it's shorter than MINIMUM_MOVE_COUNT trading days.
 *
 * @param history The ticker's price history.
 * @param isMove Returns whether a day's close continues the streak, given it and the prior close.
 */
const getStreak = (history, isMove) => {
  const last = history.length - 1
  let day = last
  while (day > 0 && isMove(parseFloat(history[day].close), parseFloat(history[day - 1].close))) {
    day--
  }

  const dayCount = last - day
  if (dayCount < MINIMUM_MOVE_COUNT) {
    return null
  }
  const percentage = (history[last].close - history[day].close) / history[day].close
  return { dayCount, percentage }
}

const getNotableMoves = isMove => {
  const moves = []
  props.userData.positions.forEach(position => {
    const ticker = position.ticker
    const streak = getStreak(store.history[ticker].history, isMove)
    if (streak) {
      moves.push({ ticker, ...streak })
    }
  })
  return moves
}

// Largest gain first
const notableMovesUp = computed(() => getNotableMoves((close, prevClose) => close > prevClose)
  .sort((a, b) => b.percentage - a.percentage))

// Largest loss first
const notableMovesDown = computed(() => getNotableMoves((close, prevClose) => close < prevClose)
  .sort((a, b) => a.percentage - b.percentage))

const getAmountDeltaClass = value => getPrimaryDeltaClass(value)
</script>

<style scoped>
.no-movers {
  margin: 0 1rem;
}

.emphasized {
  font-weight: bold;
}
.ticker {
  text-transform: uppercase;
}
</style>
