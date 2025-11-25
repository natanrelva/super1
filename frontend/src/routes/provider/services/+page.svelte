<script>
	import { onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import { api } from '$lib/api';
	import { goto } from '$app/navigation';

	let services = [];
	let loading = true;

	onMount(async () => {
		if (!$auth.user || $auth.user.role !== 'provider') {
			goto('/login');
			return;
		}
		await loadServices();
	});

	async function loadServices() {
		loading = true;
		try {
			const response = await api.get('/provider/services');
			services = response.services;
		} catch (err) {
			console.error('Error loading services:', err);
		} finally {
			loading = false;
		}
	}

	function formatPrice(price) {
		return new Intl.NumberFormat('pt-BR', {
			style: 'currency',
			currency: 'BRL'
		}).format(price);
	}

	function formatDuration(minutes) {
		const hours = Math.floor(minutes / 60);
		const mins = minutes % 60;
		if (hours > 0 && mins > 0) return `${hours}h ${mins}min`;
		if (hours > 0) return `${hours}h`;
		return `${mins}min`;
	}
</script>

<div class="max-w-7xl mx-auto px-4 py-8">
	<div class="flex justify-between items-center mb-8">
		<h1 class="text-4xl font-bold">Meus Serviços</h1>
		<a
			href="/provider/services/new"
			class="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold"
		>
			➕ Criar Novo Serviço
		</a>
	</div>

	{#if loading}
		<div class="text-center py-12">
			<div class="text-gray-600">Carregando...</div>
		</div>
	{:else if services.length === 0}
		<div class="bg-white rounded-lg shadow p-12 text-center">
			<div class="text-6xl mb-4">📋</div>
			<h2 class="text-2xl font-semibold text-gray-700 mb-4">
				Nenhum serviço cadastrado
			</h2>
			<p class="text-gray-600 mb-6">
				Comece criando seu primeiro serviço para receber contratações
			</p>
			<a
				href="/provider/services/new"
				class="inline-block px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
			>
				Criar Primeiro Serviço
			</a>
		</div>
	{:else}
		<div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
			{#each services as service}
				<div class="bg-white rounded-lg shadow hover:shadow-xl transition-shadow">
					<div class="h-48 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-t-lg flex items-center justify-center">
						<span class="text-6xl">
							{service.service_type_icon || '📦'}
						</span>
					</div>

					<div class="p-6">
						<div class="flex items-center justify-between mb-2">
							<span class="text-sm text-gray-500">{service.service_type_name}</span>
							<span class="px-2 py-1 text-xs rounded {service.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}">
								{service.active ? 'Ativo' : 'Inativo'}
							</span>
						</div>

						<h3 class="text-xl font-bold mb-2">{service.name}</h3>

						<p class="text-gray-600 text-sm mb-4 line-clamp-2">
							{service.description}
						</p>

						{#if service.variations && service.variations.length > 0}
							<div class="mb-4">
								<div class="text-sm font-medium text-gray-700 mb-2">
									Variações ({service.variations.length})
								</div>
								<div class="space-y-1">
									{#each service.variations.slice(0, 2) as variation}
										<div class="flex justify-between text-sm">
											<span class="text-gray-600">{variation.name}</span>
											<span class="font-semibold text-indigo-600">
												{formatPrice(variation.price)}
											</span>
										</div>
									{/each}
									{#if service.variations.length > 2}
										<div class="text-xs text-gray-500">
											+{service.variations.length - 2} mais
										</div>
									{/if}
								</div>
							</div>
						{/if}

						<div class="flex gap-2">
							<a
								href="/provider/services/{service.id}/edit"
								class="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded hover:bg-gray-200 text-center text-sm font-medium"
							>
								✏️ Editar
							</a>
							<a
								href="/services/{service.id}"
								class="flex-1 px-4 py-2 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 text-center text-sm font-medium"
							>
								👁️ Ver
							</a>
						</div>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>

<style>
	.line-clamp-2 {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
</style>
