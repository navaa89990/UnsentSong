<template>
  <div class="flex min-h-screen flex-col overflow-x-clip bg-warm-bg font-sans text-warm-text antialiased">
    <NuxtRouteAnnouncer />

    <AppNavbar />

    <main class="flex-1">
      <NuxtPage />
    </main>

    <AppFooter />
  </div>
</template>
