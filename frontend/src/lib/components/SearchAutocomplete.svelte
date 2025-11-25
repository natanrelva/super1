<script>
	import { api } from '$lib/api';
	import { goto } from '$app/navigation';
	
	export let onSearch = () => {};
	
	let searchQuery = '';
	let suggestions = [];
	let showSuggestions = false;
	let loading = false;
	let debounceTimer;
	
	async function loadSuggestions() {
		if (searchQuery.length < 2) {
			suggestions = [];
			showSuggestions = false;
			return;
		}
		
		loading = true;
		try {
			const response = await api.get(`/autocomplete?q=${encodeURIComponent(searchQuery)}`);
			suggestions = response.suggestions;
			showSuggestions = suggestions.length > 0;
		} catch (err) {
			console.error('Error loading suggestions:', err);
			suggestions = [];
		} finally {
			loading = false;
		}
	}
	
	function handleInput() {
		clearTimeout(debounceTimer);
		debounceTimer = setTimeout(() => {
			loadSuggestions();
		}, 300);
	}
	
	function selectSuggestion(suggestion) {
		searchQuery = suggestion.name;
		showSuggestions = false;
		goto(`/services/${suggestion.id}`);
	}
	
	function handleSearch() {
		showSuggestions = false;
		onSearch(searchQuery);
	}
	
	function handleKeydown(e) {
		if (e.key === 'Enter') {
			handleSearch();
		} else if (e.key === 'Escape') {
			showSuggestions = false;
		}
	}
	
	function handleBlur() {
		// Delay to allow click on suggestion
		setTimeout(() => {
			showSuggestions = false;
		}, 200);
	}
</script>

<div class="relative">
	<div class="relative">
		<input
			type="text"
			bind:value={searchQuery}
			on:input={handleInput}
			on:keydown={handleKeydown}
			on:blur={handleBlur}
			on:focus={() => searchQuery.length >= 2 && suggestions.length > 0 && (showSuggestions = true)}
			placeholder="Buscar serviços... (ex: manicure, pintura)"
			class="w-full px-4 py-3 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
		/>
		<button
			on:click={handleSearch}
			class="absolute right-2 top-1/2 -translate-y-1/2 px-4 py-1.5 bg-indigo-600 text-white rounded hover:bg-indigo-700"
		>
			🔍
		</button>
	</div>
	
	{#if showSuggestions}
		<div class="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-96 overflow-y-auto">
			{#if loading}
				<div class="p-4 text-center text-gray-500">
					Buscando...
				</div>
			{:else if suggestions.length > 0}
				<div class="py-2">
					{#each suggestions as suggestion}
						<button
							on:click={() => selectSuggestion(suggestion)}
							class="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors border-b last:border-b-0"
						>
							<div class="flex items-start justify-between">
								<div class="flex-1">
									<div class="font-semibold text-gray-900">
										{suggestion.name}
									</div>
									<div class="text-sm text-gray-600 mt-1">
										<span class="inline-block px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded text-xs mr-2">
											{suggestion.service_type}
										</span>
										{suggestion.provider} • {suggestion.city}
									</div>
								</div>
								<div class="text-gray-400 ml-2">
									→
								</div>
							</div>
						</button>
					{/each}
				</div>
			{:else}
				<div class="p-4 text-center text-gray-500">
					Nenhuma sugestão encontrada
				</div>
			{/if}
		</div>
	{/if}
</div>
