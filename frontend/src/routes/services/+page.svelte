<script>
	import { onMount } from 'svelte';
	import { api } from '$lib/api';
	import SearchAutocomplete from '$lib/components/SearchAutocomplete.svelte';
	import SearchFacets from '$lib/components/SearchFacets.svelte';

	let services = [];
	let serviceTypes = [];
	let cities = [];
	let loading = true;
	let error = '';
	let searchQuery = '';
	let selectedType = '';
	let selectedCity = '';
	let selectedState = '';

	onMount(async () => {
		await Promise.all([loadServiceTypes(), loadCities()]);
		await loadServices();
	});

	async function loadServiceTypes() {
		try {
			const response = await api.get('/service-types');
			serviceTypes = response.serviceTypes;
		} catch (err) {
			console.error('Error loading service types:', err);
		}
	}

	async function loadCities() {
		try {
			const response = await api.get('/cities');
			cities = response.cities;
		} catch (err) {
			console.error('Error loading cities:', err);
		}
	}

	async function loadServices() {
		loading = true;
		error = '';
		
		try {
			let endpoint = '/services';
			const params = new URLSearchParams();
			
			if (selectedType) params.append('type', selectedType);
			if (searchQuery) params.append('search', searchQuery);
			if (selectedCity) params.append('city', selectedCity);
			if (selectedState) params.append('state', selectedState);
			
			if (params.toString()) {
				endpoint += '?' + params.toString();
			}
			
			const response = await api.get(endpoint);
			services = response.services;
		} catch (err) {
			error = err.message;
		} finally {
			loading = false;
		}
	}

	function handleSearch() {
		loadServices();
	}

	function formatPrice(price) {
		return new Intl.NumberFormat('pt-BR', {
			style: 'currency',
			currency: 'BRL'
		}).format(price);
	}
</script>

<div class="max-w-7xl mx-auto px-4 py-8">
	<h1 class="text-4xl font-bold mb-8">Serviços Disponíveis</h1>

	<!-- Search with Autocomplete -->
	<div class="mb-8">
		<SearchAutocomplete onSearch={(query) => {
			searchQuery = query;
			handleSearch();
		}} />
	</div>

	<div class="grid lg:grid-cols-4 gap-8">
		<!-- Facets Sidebar -->
		<div class="lg:col-span-1">
			<SearchFacets 
				bind:searchQuery
				bind:selectedType
				bind:selectedCity
				onFilterChange={handleSearch}
			/>
		</div>

		<!-- Results -->
		<div class="lg:col-span-3">

			<!-- Results -->
			{#if loading}
				<div class="text-center py-12">
					<div class="text-gray-600">Carregando serviços...</div>
				</div>
			{:else if error}
				<div class="bg-red-100 text-red-700 p-4 rounded-lg">
					{error}
				</div>
			{:else if services.length === 0}
				<div class="text-center py-12">
					<div class="text-gray-600 text-lg">Nenhum serviço encontrado</div>
				</div>
			{:else}
				<div class="grid md:grid-cols-2 gap-6">
			{#each services as service}
				<a
					href="/services/{service.id}"
					class="bg-white rounded-lg shadow hover:shadow-xl transition-shadow overflow-hidden"
				>
					<div class="h-48 bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
						<span class="text-6xl">{service.service_type_icon}</span>
					</div>
					
					<div class="p-6">
						<div class="flex items-center justify-between mb-2">
							<span class="text-sm text-gray-500">{service.service_type_name}</span>
							{#if service.avg_rating > 0}
								<span class="text-sm text-yellow-600">
									⭐ {Number(service.avg_rating).toFixed(1)}
								</span>
							{/if}
						</div>
						
						<h3 class="text-xl font-bold mb-2">{service.name}</h3>
						
						<p class="text-gray-600 text-sm mb-4 line-clamp-2">
							{service.description}
						</p>
						
						<div class="flex items-center justify-between">
							<div>
								<div class="text-sm text-gray-500">Por {service.provider_name}</div>
								<div class="text-xs text-gray-400">
									{service.city}, {service.state}
								</div>
							</div>
							
							{#if service.variations && service.variations.length > 0}
								<div class="text-right">
									<div class="text-sm text-gray-500">A partir de</div>
									<div class="text-lg font-bold text-indigo-600">
										{formatPrice(Math.min(...service.variations.map(v => v.price)))}
									</div>
								</div>
							{/if}
						</div>
					</div>
				</a>
				{/each}
			</div>
		{/if}
		</div>
	</div>
</div>

<style>
	.line-clamp-2 {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
</style>
