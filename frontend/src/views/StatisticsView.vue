<template>
  <AppLayout>
    <div class="space-y-4 sm:space-y-6">
      <div class="glass-card p-3 sm:p-4">
        <div class="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-center">
          <div class="flex flex-wrap items-center gap-1 rounded-xl border border-vether-border/70 bg-vether-surface/50 p-1">
            <button
              v-for="preset in presets"
              :key="preset.key"
              type="button"
              class="rounded-lg px-3 py-2 text-xs font-medium transition-all duration-300 sm:py-1.5"
              :class="activePreset === preset.key
                ? 'bg-gradient-to-r from-vether-primary to-vether-primary-light text-black shadow-glow'
                : 'text-vether-text-secondary hover:text-vether-text'"
              @click="applyPreset(preset.key)"
            >
              {{ t(preset.labelKey) }}
            </button>
          </div>

          <div class="flex w-full flex-col gap-2 lg:ml-auto lg:w-auto lg:flex-row lg:items-center">
            <input
              v-model="filters.month"
              type="month"
              class="input-field w-full py-2 font-mono text-base [color-scheme:dark] sm:text-xs lg:w-auto"
              :aria-label="t('stats.monthLabel')"
              @change="applyMonth"
            />
            <div class="flex flex-col gap-2 min-[360px]:flex-row min-[360px]:items-center">
              <input
                v-model="filters.from"
                type="date"
                class="input-field min-w-0 flex-1 px-2 py-2 font-mono text-base [color-scheme:dark] sm:px-4 sm:text-xs lg:w-auto lg:flex-none"
                :aria-label="t('stats.from')"
              />
              <span class="hidden text-xs text-vether-text-secondary min-[360px]:inline">—</span>
              <input
                v-model="filters.to"
                type="date"
                class="input-field min-w-0 flex-1 px-2 py-2 font-mono text-base [color-scheme:dark] sm:px-4 sm:text-xs lg:w-auto lg:flex-none"
                :aria-label="t('stats.to')"
              />
            </div>
            <button type="button" class="btn-primary w-full px-4 py-2 text-xs lg:w-auto" @click="applyCustom">
              {{ t('stats.apply') }}
            </button>
          </div>
        </div>

        <p v-if="dateError" class="mt-2 text-xs text-vether-accent" role="alert">{{ dateError }}</p>

        <div class="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-vether-text-secondary">
          <span class="uppercase tracking-wider">{{ t('stats.period') }}:</span>
          <span class="font-mono text-vether-text">{{ periodLabel }}</span>
          <span v-if="loading" class="text-vether-primary-light">{{ t('common.loading') }}</span>
        </div>
      </div>

      <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard
          :title="t('dashboard.totalTrades')"
          :value="detailed.totalTrades"
          icon="chart"
          color="primary"
        />
        <StatCard
          :title="t('dashboard.winRate')"
          :value="`${detailed.winRate}%`"
          icon="trophy"
          color="success"
        />
        <StatCard
          :title="t('dashboard.totalPnl')"
          :value="formatMoney(detailed.totalProfit)"
          icon="dollar"
          :color="detailed.totalProfit >= 0 ? 'success' : 'danger'"
        />
        <StatCard
          :title="t('dashboard.avgRr')"
          :value="detailed.avgRR"
          icon="target"
          color="warning"
        />
      </div>

      <div class="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div class="glass-card p-3 sm:p-4">
          <p class="text-[10px] uppercase leading-tight tracking-wider text-vether-text-secondary sm:text-xs">{{ t('stats.winningTrades') }}</p>
          <p class="mt-1 text-xl font-bold text-vether-success sm:text-2xl">{{ detailed.winningTrades }}</p>
        </div>
        <div class="glass-card p-3 sm:p-4">
          <p class="text-[10px] uppercase leading-tight tracking-wider text-vether-text-secondary sm:text-xs">{{ t('stats.losingTrades') }}</p>
          <p class="mt-1 text-xl font-bold text-vether-danger sm:text-2xl">{{ detailed.losingTrades }}</p>
        </div>
        <div class="glass-card p-3 sm:p-4">
          <p class="text-[10px] uppercase leading-tight tracking-wider text-vether-text-secondary sm:text-xs">{{ t('stats.breakevenTrades') }}</p>
          <p class="mt-1 text-xl font-bold text-vether-warning sm:text-2xl">{{ detailed.breakevenTrades }}</p>
        </div>
        <div class="glass-card p-3 sm:p-4">
          <p class="text-[10px] uppercase leading-tight tracking-wider text-vether-text-secondary sm:text-xs">{{ t('stats.openTrades') }}</p>
          <p class="mt-1 text-xl font-bold text-vether-primary-light sm:text-2xl">{{ detailed.openTrades }}</p>
        </div>
      </div>

      <div v-if="loadError" class="glass-card flex flex-col items-center gap-3 p-10 text-center">
        <p class="text-vether-text-secondary">{{ t('common.loadError') }}</p>
        <button type="button" class="btn-secondary px-4 py-2 text-sm" @click="retryFetch">
          {{ t('common.retry') }}
        </button>
      </div>

      <div v-else-if="loading && isEmpty" class="glass-card flex items-center justify-center gap-2 p-10 text-sm text-vether-text-secondary">
        <svg class="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"></path>
        </svg>
        {{ t('common.loading') }}
      </div>

      <div v-else-if="isEmpty" class="glass-card">
        <EmptyState :title="isFiltered ? t('stats.emptyPeriod') : t('stats.noTradesYet')">
          <template #icon>
            <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </template>
          <template v-if="!isFiltered" #action>
            <router-link to="/journal" class="btn-primary inline-flex items-center px-5 py-2.5 text-sm">
              {{ t('stats.goToJournal') }}
            </router-link>
          </template>
        </EmptyState>
      </div>

      <template v-else>
        <div class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <div class="glass-card p-4 sm:p-6 lg:col-span-2">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 class="text-lg font-semibold">{{ t('stats.equityCurve') }}</h3>
                <p class="mt-0.5 text-[11px] text-vether-text-secondary">{{ t('stats.chartHint') }}</p>
              </div>
              <span
                class="font-mono text-sm font-semibold"
                :class="detailed.totalProfit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
              >
                {{ formatMoney(detailed.totalProfit, true) }}
              </span>
            </div>

            <div v-if="equityChart">
              <svg :viewBox="`0 0 ${equityChart.width} ${equityChart.height}`" class="h-44 w-full select-none sm:h-56">
                <defs>
                  <linearGradient id="equityFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#a29bfe" stop-opacity="0.35" />
                    <stop offset="100%" stop-color="#a29bfe" stop-opacity="0" />
                  </linearGradient>
                </defs>
                <line
                  :x1="equityChart.left"
                  :x2="equityChart.width - equityChart.right"
                  :y1="equityChart.zeroY"
                  :y2="equityChart.zeroY"
                  stroke="rgba(255,255,255,0.14)"
                  stroke-dasharray="4 5"
                />
                <path :d="equityChart.area" fill="url(#equityFill)" />
                <polyline
                  :points="equityChart.line"
                  fill="none"
                  stroke="#a29bfe"
                  stroke-width="2.5"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <line
                  v-if="selectedPoint"
                  :x1="selectedPoint.x"
                  :x2="selectedPoint.x"
                  :y1="equityChart.top"
                  :y2="equityChart.height - equityChart.bottom"
                  stroke="rgba(162,155,254,0.45)"
                  stroke-dasharray="3 4"
                />
                <g v-for="(point, index) in equityChart.points" :key="index">
                  <circle
                    v-if="point.trade"
                    :cx="point.x"
                    :cy="point.y"
                    :r="selectedIndex === index ? 5.5 : 3"
                    :fill="selectedIndex === index ? '#ffffff' : '#a29bfe'"
                    :stroke="selectedIndex === index ? '#a29bfe' : 'none'"
                    :stroke-width="selectedIndex === index ? 2.5 : 0"
                    class="transition-all duration-150"
                  />
                  <circle
                    v-if="point.trade"
                    :cx="point.x"
                    :cy="point.y"
                    r="12"
                    fill="transparent"
                    class="cursor-pointer"
                    @mouseenter="selectedIndex = index"
                    @click="selectedIndex = index"
                  />
                </g>
              </svg>
              <div class="mt-2 flex justify-between font-mono text-[11px] text-vether-text-secondary">
                <span>{{ formatDate(equityChart.firstDate) }}</span>
                <span>{{ formatDate(equityChart.lastDate) }}</span>
              </div>

              <div v-if="selectedTrade" class="mt-4 rounded-xl border border-vether-border/60 bg-vether-surface/40 p-4">
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div class="flex flex-wrap items-center gap-2.5">
                    <span class="font-mono text-sm font-semibold">{{ selectedTrade.pair }}</span>
                    <span :class="selectedTrade.direction === 'LONG' ? 'badge-success' : 'badge-danger'">
                      {{ selectedTrade.direction }}
                    </span>
                    <span class="text-xs text-vether-text-secondary">{{ formatFullDate(selectedTrade.date) }}</span>
                  </div>
                  <div class="text-right">
                    <p
                      class="font-mono text-sm font-semibold"
                      :class="selectedTrade.profitLoss >= 0 ? 'text-vether-success' : 'text-vether-danger'"
                    >
                      {{ formatMoney(selectedTrade.profitLoss, true) }}
                    </p>
                    <p class="text-[11px] text-vether-text-secondary">
                      {{ t('stats.cumulative') }}: {{ formatMoney(selectedTrade.cumulative, true) }}
                    </p>
                  </div>
                </div>
                <div class="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                  <div>
                    <span class="text-vether-text-secondary">{{ t('stats.entryPrice') }}:</span>
                    <span class="font-mono">{{ selectedTrade.entryPrice ?? '—' }}</span>
                  </div>
                  <div>
                    <span class="text-vether-text-secondary">{{ t('stats.exitPrice') }}:</span>
                    <span class="font-mono">{{ selectedTrade.exitPrice ?? '—' }}</span>
                  </div>
                  <div>
                    <span class="text-vether-text-secondary">{{ t('stats.lot') }}:</span>
                    <span class="font-mono">{{ selectedTrade.lotSize ?? '—' }}</span>
                  </div>
                  <div>
                    <span class="text-vether-text-secondary">{{ t('stats.rr') }}:</span>
                    <span class="font-mono">
                      {{ selectedTrade.rrRatio !== null && selectedTrade.rrRatio !== undefined ? `1:${Number(selectedTrade.rrRatio).toFixed(2)}` : '—' }}
                    </span>
                  </div>
                </div>
                <p v-if="selectedTrade.notes" class="mt-3 text-xs text-vether-text-secondary">{{ selectedTrade.notes }}</p>
              </div>
            </div>
            <p v-else class="py-8 text-center text-sm text-vether-text-secondary">
              {{ t('stats.noClosedTrades') }}
            </p>
          </div>

          <div class="glass-card p-4 sm:p-6">
            <h3 class="mb-4 text-lg font-semibold">{{ t('stats.distribution') }}</h3>
            <div class="flex flex-col items-center">
              <div class="relative h-44 w-44">
                <svg viewBox="0 0 120 120" class="h-full w-full -rotate-90">
                  <circle cx="60" cy="60" :r="donut.r" fill="none" stroke="rgba(255,255,255,0.07)" stroke-width="13" />
                  <circle
                    v-for="(seg, index) in donut.segments"
                    :key="index"
                    cx="60"
                    cy="60"
                    :r="donut.r"
                    fill="none"
                    :stroke="seg.color"
                    stroke-width="13"
                    :stroke-dasharray="seg.dasharray"
                    :stroke-dashoffset="seg.dashoffset"
                  />
                </svg>
                <div class="absolute inset-0 flex flex-col items-center justify-center">
                  <span class="text-2xl font-bold">{{ detailed.winRate }}%</span>
                  <span class="text-[10px] uppercase tracking-wider text-vether-text-secondary">{{ t('stats.winRate') }}</span>
                </div>
              </div>
              <div class="mt-5 flex flex-wrap justify-center gap-x-4 gap-y-2 text-xs">
                <span class="flex items-center gap-1.5">
                  <span class="h-2 w-2 rounded-full bg-vether-success"></span>
                  {{ t('stats.winningTrades') }}: {{ detailed.winningTrades }}
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="h-2 w-2 rounded-full bg-vether-danger"></span>
                  {{ t('stats.losingTrades') }}: {{ detailed.losingTrades }}
                </span>
                <span class="flex items-center gap-1.5">
                  <span class="h-2 w-2 rounded-full bg-vether-warning"></span>
                  {{ t('stats.breakevenTrades') }}: {{ detailed.breakevenTrades }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <div class="glass-card p-4 sm:p-6 lg:col-span-2">
            <h3 class="mb-5 text-lg font-semibold">{{ t('stats.byPair') }}</h3>
            <div v-if="detailed.byPair.length" class="space-y-4">
              <div
                v-for="row in detailed.byPair"
                :key="row.pair"
                class="grid grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-2 sm:grid-cols-[5rem_minmax(0,1fr)_auto] sm:gap-3"
              >
                <div class="min-w-0">
                  <p class="truncate font-mono text-xs font-semibold">{{ row.pair }}</p>
                  <p class="text-[10px] text-vether-text-secondary">{{ row.total }} · {{ row.winRate }}%</p>
                </div>
                <div class="relative h-7 overflow-hidden rounded-lg bg-vether-surface/60">
                  <div class="absolute inset-y-0 left-1/2 w-px bg-vether-border"></div>
                  <div
                    v-if="row.profit > 0"
                    class="absolute bottom-1 left-1/2 top-1 rounded-r-md bg-gradient-to-r from-vether-success/50 to-vether-success"
                    :style="{ width: `${pairBarWidth(row)}%` }"
                  ></div>
                  <div
                    v-else-if="row.profit < 0"
                    class="absolute bottom-1 right-1/2 top-1 rounded-l-md bg-gradient-to-l from-vether-danger/50 to-vether-danger"
                    :style="{ width: `${pairBarWidth(row)}%` }"
                  ></div>
                </div>
                <span
                  class="whitespace-nowrap pl-1 text-right font-mono text-xs font-semibold"
                  :class="row.profit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
                >
                  {{ formatMoney(row.profit, true) }}
                </span>
              </div>
            </div>
            <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noData') }}</p>
          </div>

          <div class="glass-card p-4 sm:p-6">
            <h3 class="mb-4 text-lg font-semibold">{{ t('stats.byDirection') }}</h3>
            <div class="space-y-4 sm:space-y-6">
              <div v-for="dir in directions" :key="dir.key">
                <div class="mb-2 flex items-center justify-between">
                  <span :class="dir.key === 'long' ? 'badge-success' : 'badge-danger'">{{ t(dir.labelKey) }}</span>
                  <span class="text-xs text-vether-text-secondary">{{ dir.total }} {{ t('stats.trades').toLowerCase() }}</span>
                </div>
                <div class="mb-2 flex items-end justify-between">
                  <span class="font-mono text-sm font-semibold">{{ dir.winRate }}%</span>
                  <span
                    class="font-mono text-sm font-semibold"
                    :class="dir.profit >= 0 ? 'text-vether-success' : 'text-vether-danger'"
                  >
                    {{ formatMoney(dir.profit, true) }}
                  </span>
                </div>
                <div class="h-2 overflow-hidden rounded-full bg-vether-surface">
                  <div
                    class="h-full rounded-full transition-all duration-500"
                    :class="dir.key === 'long' ? 'bg-vether-success' : 'bg-vether-danger'"
                    :style="{ width: `${dir.winRate}%` }"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3">
          <div class="glass-card p-4 sm:p-6 lg:col-span-2">
            <div class="mb-5 flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-lg font-semibold">{{ periodChart.title }}</h3>
              <span class="text-[11px] text-vether-text-secondary">{{ t('stats.clickToFilter') }}</span>
            </div>
            <div v-if="periodChart.rows.length">
              <div class="overflow-x-auto pb-1">
              <div :style="{ minWidth: chartMinWidth + 'px' }">
              <div class="relative flex h-44 items-stretch gap-4 px-2 sm:h-52 sm:gap-6">
                <div class="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-vether-border/70"></div>
                <div
                  v-for="row in periodChart.rows"
                  :key="row.key"
                  class="relative flex-1 cursor-pointer"
                  @click="applyBarFilter(row)"
                >
                  <div
                    v-if="row.profit >= 0"
                    class="absolute bottom-1/2 left-1/2 w-12 max-w-[70%] -translate-x-1/2 rounded-t-lg bg-gradient-to-t from-vether-success/30 to-vether-success transition-opacity hover:opacity-80"
                    :style="{ height: `${monthBarHeight(row.profit)}%` }"
                  >
                    <span class="absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-semibold text-vether-success">
                      {{ formatMoney(row.profit, true) }}
                    </span>
                  </div>
                  <div
                    v-else
                    class="absolute left-1/2 top-1/2 w-12 max-w-[70%] -translate-x-1/2 rounded-b-lg bg-gradient-to-b from-vether-danger/30 to-vether-danger transition-opacity hover:opacity-80"
                    :style="{ height: `${monthBarHeight(row.profit)}%` }"
                  >
                    <span class="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] font-semibold text-vether-danger">
                      {{ formatMoney(row.profit, true) }}
                    </span>
                  </div>
                </div>
              </div>
              <div class="mt-3 flex gap-4 px-2 sm:gap-6">
                <div
                  v-for="row in periodChart.rows"
                  :key="row.key"
                  class="flex-1 cursor-pointer text-center"
                  @click="applyBarFilter(row)"
                >
                  <p class="text-xs font-medium">{{ row.label }}</p>
                  <p class="mt-0.5 text-[10px] text-vether-text-secondary">{{ row.trades }} · {{ row.winRate }}%</p>
                </div>
              </div>
              </div>
              </div>
            </div>
            <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noData') }}</p>
          </div>

          <div class="glass-card p-4 sm:p-6">
            <h3 class="mb-4 text-lg font-semibold">{{ t('stats.keyMetrics') }}</h3>
            <dl class="space-y-3 text-sm">
              <div class="flex items-center justify-between gap-3">
                <dt class="text-vether-text-secondary">{{ t('stats.avgWin') }}</dt>
                <dd class="font-mono font-semibold text-vether-success">{{ formatMoney(detailed.avgWin, true) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="text-vether-text-secondary">{{ t('stats.avgLoss') }}</dt>
                <dd class="font-mono font-semibold text-vether-danger">{{ formatMoney(detailed.avgLoss) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="text-vether-text-secondary">{{ t('stats.profitFactor') }}</dt>
                <dd class="font-mono font-semibold">
                  {{ detailed.profitFactor === null ? '—' : detailed.profitFactor.toFixed(2) }}
                </dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="text-vether-text-secondary">{{ t('stats.grossProfit') }}</dt>
                <dd class="font-mono font-semibold text-vether-success">{{ formatMoney(detailed.grossProfit, true) }}</dd>
              </div>
              <div class="flex items-center justify-between gap-3">
                <dt class="text-vether-text-secondary">{{ t('stats.grossLoss') }}</dt>
                <dd class="font-mono font-semibold text-vether-danger">-{{ formatMoney(detailed.grossLoss) }}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div class="glass-card p-4 sm:p-5">
            <p class="mb-3 text-xs uppercase tracking-wider text-vether-text-secondary">{{ t('stats.bestTrade') }}</p>
            <div v-if="detailed.bestTrade" class="flex items-center justify-between gap-3">
              <div class="flex min-w-0 items-center gap-3">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vether-success/15 text-vether-success">
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                  </svg>
                </span>
                <div class="min-w-0">
                  <p class="truncate font-semibold">{{ detailed.bestTrade.pair }}</p>
                  <p class="text-xs text-vether-text-secondary">{{ detailed.bestTrade.direction }}</p>
                </div>
              </div>
              <span class="shrink-0 font-mono text-base font-bold text-vether-success sm:text-lg">
                {{ formatMoney(detailed.bestTrade.profitLoss, true) }}
              </span>
            </div>
            <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noClosedTrades') }}</p>
          </div>

          <div class="glass-card p-4 sm:p-5">
            <p class="mb-3 text-xs uppercase tracking-wider text-vether-text-secondary">{{ t('stats.worstTrade') }}</p>
            <div v-if="detailed.worstTrade" class="flex items-center justify-between gap-3">
              <div class="flex min-w-0 items-center gap-3">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-vether-danger/15 text-vether-danger">
                  <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 17h8m0 0v-8m0 8l-8-8-4 4-6-6" />
                  </svg>
                </span>
                <div class="min-w-0">
                  <p class="truncate font-semibold">{{ detailed.worstTrade.pair }}</p>
                  <p class="text-xs text-vether-text-secondary">{{ detailed.worstTrade.direction }}</p>
                </div>
              </div>
              <span class="shrink-0 font-mono text-base font-bold text-vether-danger sm:text-lg">
                {{ formatMoney(detailed.worstTrade.profitLoss, true) }}
              </span>
            </div>
            <p v-else class="text-sm text-vether-text-secondary">{{ t('stats.noClosedTrades') }}</p>
          </div>
        </div>
      </template>
    </div>
  </AppLayout>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import AppLayout from '../components/layout/AppLayout.vue'
import StatCard from '../components/dashboard/StatCard.vue'
import EmptyState from '../components/common/EmptyState.vue'
import api from '../api'
import { useI18n } from '../i18n'
import { formatDateOnly, formatMonth as formatMonthValue, formatMoney } from '../utils/format'

const { t, locale } = useI18n()

const emptyDirection = () => ({ total: 0, wins: 0, losses: 0, winRate: 0, profit: 0 })

const emptyDetailed = () => ({
  totalTrades: 0,
  winningTrades: 0,
  losingTrades: 0,
  winRate: 0,
  totalProfit: 0,
  avgProfit: 0,
  avgRR: '0:0',
  period: { start: null, end: null },
  breakevenTrades: 0,
  openTrades: 0,
  cancelledTrades: 0,
  bestTrade: null,
  worstTrade: null,
  avgWin: 0,
  avgLoss: 0,
  profitFactor: null,
  grossProfit: 0,
  grossLoss: 0,
  long: emptyDirection(),
  short: emptyDirection(),
  byPair: [],
  equityCurve: [],
  byMonth: [],
  byDay: [],
})

const detailed = ref(emptyDetailed())
const loading = ref(false)
const loadError = ref(false)
const appliedRange = ref({ start: null, end: null })
const requestedRange = ref({ start: null, end: null })
const activePreset = ref('all')
const filters = ref({ month: '', from: '', to: '' })
const dateError = ref('')

watch(
  () => [filters.value.from, filters.value.to],
  () => {
    dateError.value = ''
  }
)
const selectedIndex = ref(null)

const presets = [
  { key: 'all', labelKey: 'stats.presetAll' },
  { key: 'thisMonth', labelKey: 'stats.presetThisMonth' },
  { key: 'lastMonth', labelKey: 'stats.presetLastMonth' },
  { key: 'last30', labelKey: 'stats.presetLast30' },
  { key: 'last7', labelKey: 'stats.presetLast7' },
]

const isFiltered = computed(() => !!(appliedRange.value.start || appliedRange.value.end))

const isEmpty = computed(
  () =>
    detailed.value.totalTrades === 0 &&
    detailed.value.openTrades === 0 &&
    detailed.value.cancelledTrades === 0
)

const directions = computed(() => [
  { key: 'long', labelKey: 'stats.long', ...detailed.value.long },
  { key: 'short', labelKey: 'stats.short', ...detailed.value.short },
])

const toISODate = (date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const monthBounds = (monthStr) => {
  const [y, m] = monthStr.split('-').map(Number)
  const first = new Date(y, m - 1, 1)
  const last = new Date(y, m, 0)
  return { start: toISODate(first), end: toISODate(last) }
}

const formatFullDate = (value) =>
  formatDateOnly(value, locale.value, { day: 'numeric', month: 'short', year: 'numeric' })

const formatDate = (value) => formatDateOnly(value, locale.value)

const formatDay = (value) =>
  formatDateOnly(value, locale.value, { day: 'numeric', month: 'short' })

const formatMonth = (monthKey) => formatMonthValue(monthKey, locale.value)

const periodLabel = computed(() => {
  const { start, end } = appliedRange.value
  if (!start && !end) return t('stats.allPeriod')
  if (start && end) return `${formatFullDate(start)} — ${formatFullDate(end)}`
  if (start) return `${t('stats.from')} ${formatFullDate(start)}`
  return `${t('stats.to')} ${formatFullDate(end)}`
})

const donut = computed(() => {
  const wins = detailed.value.winningTrades
  const losses = detailed.value.losingTrades
  const breakeven = detailed.value.breakevenTrades
  const total = wins + losses + breakeven
  const r = 48
  const circumference = 2 * Math.PI * r
  let offset = 0
  const segments = []
  const add = (value, color) => {
    if (!total || value <= 0) return
    const length = (value / total) * circumference
    segments.push({
      color,
      dasharray: `${length} ${circumference - length}`,
      dashoffset: -offset,
    })
    offset += length
  }
  add(wins, '#0ecb81')
  add(losses, '#f6465d')
  add(breakeven, '#f0b90b')
  return { r, segments }
})

const byPairMax = computed(() =>
  Math.max(1, ...detailed.value.byPair.map((row) => Math.abs(row.profit)))
)

const pairBarWidth = (row) => {
  if (!row.profit) return 0
  return Math.max((Math.abs(row.profit) / byPairMax.value) * 50, 1.5)
}

const periodChart = computed(() => {
  const byMonth = detailed.value.byMonth
  const byDay = detailed.value.byDay
  const { start, end } = appliedRange.value
  const sameMonth =
    start && end && start.slice(0, 7) === end.slice(0, 7) && byDay.length > 1

  if (sameMonth) {
    return {
      title: t('stats.byDay'),
      rows: byDay.map((day) => ({
        key: day.date,
        label: formatDay(day.date),
        trades: day.trades,
        winRate: day.winRate,
        profit: day.profit,
        filterStart: day.date,
        filterEnd: day.date,
      })),
    }
  }

  return {
    title: t('stats.byMonth'),
    rows: byMonth.map((month) => ({
      key: month.month,
      label: formatMonth(month.month),
      trades: month.trades,
      winRate: month.winRate,
      profit: month.profit,
      filterStart: monthBounds(month.month).start,
      filterEnd: monthBounds(month.month).end,
    })),
  }
})

const periodMax = computed(() =>
  Math.max(1, ...periodChart.value.rows.map((row) => Math.abs(row.profit)))
)

const chartMinWidth = computed(() => Math.max(periodChart.value.rows.length * 56, 280))

const monthBarHeight = (value) => {
  if (!value) return 0
  return Math.max((Math.abs(value) / periodMax.value) * 40, 2)
}

const equityChart = computed(() => {
  const curve = detailed.value.equityCurve
  if (!curve.length) return null

  const points = [{ value: 0, date: null, trade: null }, ...curve.map((item) => ({ value: item.value, date: item.date, trade: item }))]
  const values = points.map((p) => p.value)
  let min = Math.min(...values, 0)
  let max = Math.max(...values, 0)
  if (min === max) max = min + 1

  const span = max - min
  const paddedMin = min - span * 0.1
  const paddedMax = max + span * 0.1
  const width = 640
  const height = 240
  const left = 16
  const right = 16
  const top = 18
  const bottom = 18
  const innerW = width - left - right
  const innerH = height - top - bottom

  const xAt = (i) => left + (i / (points.length - 1)) * innerW
  const yAt = (v) => top + (1 - (v - paddedMin) / (paddedMax - paddedMin)) * innerH

  const coords = points.map((p, i) => ({
    x: xAt(i),
    y: yAt(p.value),
    value: p.value,
    date: p.date,
    trade: p.trade,
  }))

  const line = coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
  const area =
    `M ${coords[0].x.toFixed(1)},${(height - bottom).toFixed(1)} ` +
    coords.map((c) => `L ${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ') +
    ` L ${coords[coords.length - 1].x.toFixed(1)},${(height - bottom).toFixed(1)} Z`

  const dated = curve.filter((item) => item.date)
  return {
    width,
    height,
    left,
    right,
    top,
    bottom,
    zeroY: yAt(0),
    line,
    area,
    points: coords,
    firstDate: dated.length ? dated[0].date : null,
    lastDate: dated.length ? dated[dated.length - 1].date : null,
  }
})

const selectedPoint = computed(() => {
  const chart = equityChart.value
  if (!chart || selectedIndex.value === null) return null
  return chart.points[selectedIndex.value] || null
})

const selectedTrade = computed(() => {
  const point = selectedPoint.value
  if (!point || !point.trade) return null
  return {
    ...point.trade,
    cumulative: point.value,
    date: point.date,
  }
})

let statsRequestSeq = 0

const fetchDetailed = async (start = null, end = null) => {
  const seq = ++statsRequestSeq
  requestedRange.value = { start, end }
  loading.value = true
  loadError.value = false
  try {
    const params = {}
    if (start) params.start_date = start
    if (end) params.end_date = end
    const response = await api.get('/trades/stats/detailed', { params })
    if (seq !== statsRequestSeq) return
    const raw = response.data || {}
    const merged = {
      ...emptyDetailed(),
      ...raw,
      period: raw.period && typeof raw.period === 'object' ? raw.period : { start, end },
      long: { ...emptyDirection(), ...(raw.long || {}) },
      short: { ...emptyDirection(), ...(raw.short || {}) },
      byPair: Array.isArray(raw.byPair) ? raw.byPair : [],
      equityCurve: Array.isArray(raw.equityCurve) ? raw.equityCurve : [],
      byMonth: Array.isArray(raw.byMonth) ? raw.byMonth : [],
      byDay: Array.isArray(raw.byDay) ? raw.byDay : [],
    }
    detailed.value = merged

    const range = {
      start: merged.period.start || start || null,
      end: merged.period.end || end || null,
    }
    appliedRange.value = range
    filters.value.from = range.start || ''
    filters.value.to = range.end || ''

    const sameMonth =
      range.start && range.end && range.start.slice(0, 7) === range.end.slice(0, 7)
    const startsFirst = range.start && range.start.slice(8, 10) === '01'
    const endsLast =
      range.end &&
      (() => {
        const b = monthBounds(range.end.slice(0, 7))
        return b.end === range.end
      })()
    filters.value.month = sameMonth && startsFirst && endsLast ? range.start.slice(0, 7) : ''

    selectedIndex.value = merged.equityCurve.length ? merged.equityCurve.length : null
  } catch {
    if (seq !== statsRequestSeq) return
    detailed.value = emptyDetailed()
    selectedIndex.value = null
    loadError.value = true
  } finally {
    if (seq === statsRequestSeq) loading.value = false
  }
}

const retryFetch = () => {
  fetchDetailed(requestedRange.value.start, requestedRange.value.end)
}

const applyRange = (start, end, presetKey) => {
  activePreset.value = presetKey
  dateError.value = ''
  fetchDetailed(start, end)
}

const applyPreset = (key) => {
  const now = new Date()
  if (key === 'all') {
    applyRange(null, null, 'all')
    return
  }
  if (key === 'thisMonth') {
    const b = monthBounds(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)
    applyRange(b.start, b.end, key)
    return
  }
  if (key === 'lastMonth') {
    const d = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const b = monthBounds(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
    applyRange(b.start, b.end, key)
    return
  }
  if (key === 'last30') {
    const from = new Date(now)
    from.setDate(now.getDate() - 29)
    applyRange(toISODate(from), toISODate(now), key)
    return
  }
  if (key === 'last7') {
    const from = new Date(now)
    from.setDate(now.getDate() - 6)
    applyRange(toISODate(from), toISODate(now), key)
  }
}

const applyMonth = () => {
  if (!filters.value.month) return
  const b = monthBounds(filters.value.month)
  applyRange(b.start, b.end, 'custom')
}

const applyCustom = () => {
  const start = filters.value.from || null
  const end = filters.value.to || null
  if (start && end && start > end) {
    dateError.value = t('stats.dateRangeError')
    return
  }
  applyRange(start, end, 'custom')
}

const applyBarFilter = (row) => {
  applyRange(row.filterStart, row.filterEnd, 'custom')
}

onMounted(() => {
  fetchDetailed()
})
</script>
