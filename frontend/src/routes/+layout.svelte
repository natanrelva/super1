<script lang="ts">
	import './layout.css';
	import favicon from '$lib/assets/favicon.svg';
	import Navbar from '$lib/components/Navbar.svelte';
	
	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<title>Mini Marketplace de Serviços</title>
</svelte:head>

<div class="min-h-screen bg-gray-50">
	<Navbar />
	<main>
		{@render children()}
	</main>
</div>
