<script>
	import { onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import { api } from '$lib/api';
	import { goto } from '$app/navigation';

	let serviceTypes = [];
	let loading = false;
	let error = '';

	// Service data
	let serviceTypeId = '';
	let name = '';
	let description = '';
	let variations = [
		{ name: '', price: '', duration_minutes: '' }
	];

	onMount(async () => {
		if (!$auth.user || $auth.user.role !== 'provider') {
			goto('/login');
			return;
		}
		await loadServiceTypes();
	});

	async function loadServiceTypes() {
		try {
			const response = await api.get('/service-types');
			serviceTypes = response.serviceTypes;
		} catch (err) {
			console.error('Error loading service types:', err);
		}
	}

	function addVariation() {
		variations = [...variations, { name: '', price: '', duration_minutes: '' }];
	}

	function removeVariation(index) {
		variations = variations.filter((_, i) => i !== index);
	}

	async function handleSubmit() {
		error = '';
		
		// Validations
		if (!serviceTypeId || !name || !description) {
			error = 'Preencha todos os campos obrigatórios';
			return;
		}

		if (variations.length === 0) {
			error = 'Adicione pelo menos uma variação';
			return;
		}

		for (const v of variations) {
			if (!v.name || !v.price || !v.duration_minutes) {
				error = 'Preencha todos os campos das variações';
				return;
			}
		}

		loading = true;

		try {
			// Create service
			const serviceResponse = await api.post('/services', {
				service_type_id: parseInt(serviceTypeId),
				name,
				description,
				photos: []
			});

			const serviceId = serviceResponse.service.id;

			// Create variations
			for (const variation of variations) {
				await api.post(`/services/${serviceId}/variations`, {
					name: variation.name,
					price: parseFloat(variation.price),
					duration_minutes: parseInt(variation.duration_minutes)
				});
			}

			goto('/provider/services');
		} catch (err) {
			error = err.message;
		} finally {
			loading = false;
		}
	}
</script>

<div class="max-w-4xl mx-auto px-4 py-8">
	<div class="mb-8">
		<a href="/provider/services" class="text-indigo-600 hover:text-indigo-700 mb-4 inline-block">
			← Voltar para Meus Serviços
		</a>
		<h1 class="text-4xl font-bold">Criar Novo Serviço</h1>
	</div>

	<div class="bg-white rounded-lg shadow-lg p-8">
		{#if error}
			<div class="mb-6 p-4 bg-red-100 text-red-700 rounded-lg">
				{error}
			</div>
		{/if}

		<form on:submit|preventDefault={handleSubmit}>
			<!-- Service Type -->
			<div class="mb-6">
				<label for="serviceType" class="block text-sm font-medium text-gray-700 mb-2">
					Tipo de Serviço *
				</label>
				<select
					id="serviceType"
					bind:value={serviceTypeId}
					required
					class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
				>
					<option value="">Selecione um tipo</option>
					{#each serviceTypes as type}
						<option value={type.id}>{type.icon} {type.name}</option>
					{/each}
				</select>
			</div>

			<!-- Name -->
			<div class="mb-6">
				<label for="name" class="block text-sm font-medium text-gray-700 mb-2">
					Nome do Serviço *
				</label>
				<input
					id="name"
					type="text"
					bind:value={name}
					required
					placeholder="Ex: Manicure Profissional"
					class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
				/>
			</div>

			<!-- Description -->
			<div class="mb-6">
				<label for="description" class="block text-sm font-medium text-gray-700 mb-2">
					Descrição *
				</label>
				<textarea
					id="description"
					bind:value={description}
					required
					rows="4"
					placeholder="Descreva seu serviço em detalhes..."
					class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
				></textarea>
			</div>

			<!-- Variations -->
			<div class="mb-6">
				<div class="flex justify-between items-center mb-4">
					<label class="block text-sm font-medium text-gray-700">
						Variações do Serviço *
					</label>
					<button
						type="button"
						on:click={addVariation}
						class="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 text-sm"
					>
						➕ Adicionar Variação
					</button>
				</div>

				<div class="space-y-4">
					{#each variations as variation, index}
						<div class="border border-gray-200 rounded-lg p-4">
							<div class="flex justify-between items-center mb-3">
								<span class="font-medium text-gray-700">Variação {index + 1}</span>
								{#if variations.length > 1}
									<button
										type="button"
										on:click={() => removeVariation(index)}
										class="text-red-600 hover:text-red-700 text-sm"
									>
										🗑️ Remover
									</button>
								{/if}
							</div>

							<div class="grid md:grid-cols-3 gap-4">
								<div>
									<label class="block text-sm text-gray-600 mb-1">
										Nome *
									</label>
									<input
										type="text"
										bind:value={variation.name}
										required
										placeholder="Ex: Pé com pintura"
										class="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500"
									/>
								</div>

								<div>
									<label class="block text-sm text-gray-600 mb-1">
										Preço (R$) *
									</label>
									<input
										type="number"
										step="0.01"
										min="0"
										bind:value={variation.price}
										required
										placeholder="30.00"
										class="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500"
									/>
								</div>

								<div>
									<label class="block text-sm text-gray-600 mb-1">
										Duração (minutos) *
									</label>
									<input
										type="number"
										min="1"
										bind:value={variation.duration_minutes}
										required
										placeholder="60"
										class="w-full px-3 py-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500"
									/>
								</div>
							</div>
						</div>
					{/each}
				</div>
			</div>

			<!-- Submit -->
			<div class="flex gap-4">
				<button
					type="button"
					on:click={() => goto('/provider/services')}
					class="flex-1 px-6 py-3 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 font-semibold"
				>
					Cancelar
				</button>
				<button
					type="submit"
					disabled={loading}
					class="flex-1 px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 font-semibold"
				>
					{loading ? 'Criando...' : 'Criar Serviço'}
				</button>
			</div>
		</form>
	</div>
</div>
