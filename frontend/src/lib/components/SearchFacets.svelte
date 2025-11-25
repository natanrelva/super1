<script>
	import { onMount } from 'svelte';
	import { api } from '$lib/api';
	
	export let searchQuery = '';
	export let selectedType = '';
	export let selectedCity = '';
	export let onFilterChange = () => {};
	
	let facets = {
		service_types: [],
		cities: [],
		states: []
	};
	let loading = true;
	
	$: loadFacets(searchQuery, selectedType, selectedCity);
	
	async function loadFacets(query, type, city) {
		loading = true;
		try {
			const params = new URLSearchParams();
			if (query) params.append('q', query);
			if (type) params.append('type', type);
			if (city) params.append('city', city);
			
			const endpoint = params.toString() ? `/facets?${params}` : '/facets';
			const response = await api.get(endpoint);
			facets = response.facets;
		} catch (err) {
			console.error('Error loading facets:', err);
		} finally {
			loading = false;
		}
	}
	
	onMount(() => {
		loadFacets(searchQuery, selectedType, selectedCity);
	});
</script>

<div class="bg-white rounded-lg shadow p-6">
	<h3 class="text-lg font-semibold mb-4">Filtros</h3>
	
	{#if loading}
		<div class="text-center py-4 text-gray-500">Carregando...</div>
	{:else}
		<!-- Service Types Facet -->
		{#if facets.service_types.length > 0}
			<div class="mb-6">
				<h4 class="font-medium text-gray-700 mb-3">Categorias</h4>
				<div class="space-y-2">
					{#each facets.service_types as type}
						<button
							on:click={() => {
								selectedType = selectedType === type.name ? '' : type.name;
								onFilterChange();
							}}
							class="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-gray-50 transition-colors {selectedType === type.name ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700'}"
						>
							<span class="text-sm">{type.name}</span>
							<span class="text-xs bg-gray-200 px-2 py-0.5 rounded-full {selectedType === type.name ? 'bg-indigo-200' : ''}">
								{type.count}
							</span>
						</button>
					{/each}
				</div>
			</div>
		{/if}
		
		<!-- Cities Facet -->
		{#if facets.cities.length > 0}
			<div class="mb-6">
				<h4 class="font-medium text-gray-700 mb-3">Cidades</h4>
				<div class="space-y-2 max-h-64 overflow-y-auto">
					{#each facets.cities as city}
						<button
							on:click={() => {
								selectedCity = selectedCity === city.name ? '' : city.name;
								onFilterChange();
							}}
							class="w-full flex items-center justify-between px-3 py-2 rounded hover:bg-gray-50 transition-colors {selectedCity === city.name ? 'bg-indigo-50 text-indigo-700' : 'text-gray-700'}"
						>
							<span class="text-sm">📍 {city.name}</span>
							<span class="text-xs bg-gray-200 px-2 py-0.5 rounded-full {selectedCity === city.name ? 'bg-indigo-200' : ''}">
								{city.count}
							</span>
						</button>
					{/each}
				</div>
			</div>
		{/if}
		
		<!-- Clear Filters -->
		{#if selectedType || selectedCity}
			<button
				on:click={() => {
					selectedType = '';
					selectedCity = '';
					onFilterChange();
				}}
				class="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-sm font-medium"
			>
				Limpar Filtros
			</button>
		{/if}
	{/if}
</div>
